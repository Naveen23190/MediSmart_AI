package com.medismart.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.medismart.dto.AppointmentResponse;
import com.medismart.dto.BookAppointmentRequest;
import com.medismart.dto.QueueItem;
import com.medismart.dto.QueueResponse;
import com.medismart.entity.Appointment;
import com.medismart.entity.AppointmentStatus;
import com.medismart.entity.Doctor;
import com.medismart.entity.Patient;
import com.medismart.exception.ResourceNotFoundException;
import com.medismart.repository.AppointmentRepository;
import com.medismart.repository.DoctorRepository;
import com.medismart.repository.PatientRepository;

import lombok.RequiredArgsConstructor;

/**
 * Token booking + live queue management.
 *
 * <ul>
 *   <li>{@link #book} - allocate the next token and produce the AI symptom summary.</li>
 *   <li>{@link #todayQueue} - live queue the doctor and the patient both watch.</li>
 *   <li>{@link #next} - the doctor's "NEXT" button.</li>
 * </ul>
 */
@Service
@RequiredArgsConstructor
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final TokenService tokenService;
    private final AiService aiService;

    @Value("${medismart.queue.avg-minutes-per-patient:8}")
    private int avgMinutesPerPatient;

    // --------------------------------------------------------------- booking

    @Transactional
    public AppointmentResponse book(BookAppointmentRequest request) {
        Patient patient = patientRepository.findById(request.patientId())
                .orElseThrow(() -> ResourceNotFoundException.of("Patient", request.patientId()));

        // Pessimistic lock: two people clicking "Book Token" at the same time for the
        // same doctor are serialised here, so they can never get the same token number.
        Doctor doctor = doctorRepository.findByIdForUpdate(request.doctorId())
                .orElseThrow(() -> ResourceNotFoundException.of("Doctor", request.doctorId()));

        if (!doctor.isAvailable()) {
            throw new IllegalStateException("Dr. " + doctor.getName() + " is not available for booking right now.");
        }

        LocalDate today = LocalDate.now();
        int lastToken = appointmentRepository
                .findFirstByDoctorIdAndAppointmentDateOrderByTokenNoDesc(doctor.getId(), today)
                .map(Appointment::getTokenNo)
                .orElse(0);
        int tokenNo = tokenService.generateNextToken(lastToken);

        String symptoms = trimToNull(request.symptoms());
        String aiSummary = symptoms == null ? null : aiService.summarizeSymptoms(symptoms);

        Appointment appointment = Appointment.builder()
                .patient(patient)
                .doctor(doctor)
                .tokenNo(tokenNo)
                .status(AppointmentStatus.WAITING)
                .symptoms(symptoms)
                .aiSummary(aiSummary)
                .appointmentDate(today)
                .build();

        return toResponse(appointmentRepository.saveAndFlush(appointment));
    }

    // ----------------------------------------------------------------- queue

    @Transactional(readOnly = true)
    public QueueResponse todayQueue(Long doctorId) {
        return buildQueue(doctorId, LocalDate.now());
    }

    /**
     * Doctor pressed "NEXT".
     *
     * <p>If nobody is being seen yet, the given token simply starts the consultation.
     * Otherwise the current patient is marked DONE and the next waiting token is called in.</p>
     */
    @Transactional
    public QueueResponse next(Long appointmentId) {
        Appointment current = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> ResourceNotFoundException.of("Appointment", appointmentId));

        Long doctorId = current.getDoctor().getId();
        LocalDate date = current.getAppointmentDate();

        boolean consultationRunning = appointmentRepository
                .findFirstByDoctorIdAndAppointmentDateAndStatusOrderByTokenNoAsc(doctorId, date, AppointmentStatus.IN_CONSULTATION)
                .isPresent();

        if (current.getStatus() == AppointmentStatus.WAITING && !consultationRunning) {
            current.setStatus(AppointmentStatus.IN_CONSULTATION);
        } else {
            current.setStatus(AppointmentStatus.DONE);
            current.setCompletedAt(LocalDateTime.now());
            appointmentRepository
                    .findFirstByDoctorIdAndAppointmentDateAndStatusOrderByTokenNoAsc(doctorId, date, AppointmentStatus.WAITING)
                    .ifPresent(nextPatient -> nextPatient.setStatus(AppointmentStatus.IN_CONSULTATION));
        }

        appointmentRepository.flush();
        return buildQueue(doctorId, date);
    }

    @Transactional(readOnly = true)
    public List<AppointmentResponse> appointmentsOfPatient(Long patientId) {
        if (!patientRepository.existsById(patientId)) {
            throw ResourceNotFoundException.of("Patient", patientId);
        }
        return appointmentRepository.findByPatientIdOrderByAppointmentDateDescTokenNoDesc(patientId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // -------------------------------------------------------------- mapping

    private QueueResponse buildQueue(Long doctorId, LocalDate date) {
        Doctor doctor = doctorRepository.findById(doctorId)
                .orElseThrow(() -> ResourceNotFoundException.of("Doctor", doctorId));

        List<Appointment> appointments =
                appointmentRepository.findByDoctorIdAndAppointmentDateOrderByTokenNoAsc(doctorId, date);

        List<QueueItem> items = new ArrayList<>();
        int waitingSoFar = 0;
        Integer currentToken = null;
        Integer lastDoneToken = null;

        for (Appointment appointment : appointments) {
            int position = 0;
            int etaMinutes = 0;

            if (appointment.getStatus() == AppointmentStatus.WAITING) {
                position = waitingSoFar;
                etaMinutes = tokenService.estimateWaitMinutes(position, avgMinutesPerPatient);
                waitingSoFar++;
            } else if (appointment.getStatus() == AppointmentStatus.IN_CONSULTATION) {
                currentToken = appointment.getTokenNo();
            } else {
                lastDoneToken = appointment.getTokenNo();
            }

            items.add(new QueueItem(
                    appointment.getId(),
                    appointment.getTokenNo(),
                    appointment.getPatient().getName(),
                    appointment.getPatient().getAge(),
                    appointment.getPatient().getGender(),
                    appointment.getStatus().name(),
                    appointment.getSymptoms(),
                    appointment.getAiSummary(),
                    position,
                    etaMinutes));
        }

        int current = currentToken != null ? currentToken : (lastDoneToken != null ? lastDoneToken : 0);
        long waiting = appointmentRepository.countByDoctorIdAndAppointmentDateAndStatus(doctorId, date, AppointmentStatus.WAITING);
        long done = appointmentRepository.countByDoctorIdAndAppointmentDateAndStatus(doctorId, date, AppointmentStatus.DONE);

        return new QueueResponse(doctorId, doctor.getName(), doctor.getSpecialization(),
                current, items.size(), waiting, done, avgMinutesPerPatient, items);
    }

    private AppointmentResponse toResponse(Appointment appointment) {
        LocalDate date = appointment.getAppointmentDate();
        List<Appointment> sameDay =
                appointmentRepository.findByDoctorIdAndAppointmentDateOrderByTokenNoAsc(appointment.getDoctor().getId(), date);

        List<Integer> waitingTokens = sameDay.stream()
                .filter(a -> a.getStatus() == AppointmentStatus.WAITING)
                .map(Appointment::getTokenNo)
                .toList();

        int position = tokenService.patientsAhead(appointment.getTokenNo(), waitingTokens);
        int currentToken = sameDay.stream()
                .filter(a -> a.getStatus() == AppointmentStatus.IN_CONSULTATION)
                .map(Appointment::getTokenNo)
                .findFirst()
                .orElseGet(() -> sameDay.stream()
                        .filter(a -> a.getStatus() == AppointmentStatus.DONE)
                        .map(Appointment::getTokenNo)
                        .max(Integer::compareTo)
                        .orElse(0));

        int etaMinutes = appointment.getStatus() == AppointmentStatus.WAITING
                ? tokenService.estimateWaitMinutes(position, avgMinutesPerPatient)
                : 0;

        return new AppointmentResponse(
                appointment.getId(),
                appointment.getTokenNo(),
                appointment.getPatient().getId(),
                appointment.getPatient().getName(),
                appointment.getPatient().getAge(),
                appointment.getPatient().getGender(),
                appointment.getPatient().getPhone(),
                appointment.getDoctor().getId(),
                appointment.getDoctor().getName(),
                appointment.getDoctor().getSpecialization(),
                appointment.getDoctor().getRoom(),
                appointment.getDoctor().getFee(),
                appointment.getStatus().name(),
                appointment.getSymptoms(),
                appointment.getAiSummary(),
                appointment.getAppointmentDate(),
                appointment.getCreatedAt(),
                position,
                etaMinutes,
                currentToken);
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
