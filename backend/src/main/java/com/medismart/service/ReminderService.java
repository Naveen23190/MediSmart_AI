package com.medismart.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.medismart.dto.ReminderRequest;
import com.medismart.dto.ReminderResponse;
import com.medismart.entity.Appointment;
import com.medismart.entity.MedicineReminder;
import com.medismart.exception.ResourceNotFoundException;
import com.medismart.repository.AppointmentRepository;
import com.medismart.repository.MedicineReminderRepository;

import lombok.RequiredArgsConstructor;

/** Medicine reminders shown to the patient after the consultation. */
@Service
@RequiredArgsConstructor
public class ReminderService {

    private final MedicineReminderRepository reminderRepository;
    private final AppointmentRepository appointmentRepository;

    @Transactional
    public ReminderResponse create(ReminderRequest request) {
        Appointment appointment = appointmentRepository.findById(request.appointmentId())
                .orElseThrow(() -> ResourceNotFoundException.of("Appointment", request.appointmentId()));

        MedicineReminder reminder = MedicineReminder.builder()
                .appointment(appointment)
                .medicine(request.medicine())
                .dosage(request.dosage())
                .timeOfDay(request.timeOfDay())
                .instruction(request.instruction())
                .build();

        return toResponse(reminderRepository.save(reminder));
    }

    @Transactional(readOnly = true)
    public List<ReminderResponse> byAppointment(Long appointmentId) {
        return reminderRepository.findByAppointmentId(appointmentId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    /** Adds a small demo prescription the first time a bill is generated for a token. */
    @Transactional
    public void seedSamplePrescriptionIfEmpty(Appointment appointment) {
        if (reminderRepository.existsByAppointmentId(appointment.getId())) {
            return;
        }
        reminderRepository.saveAll(List.of(
                MedicineReminder.builder().appointment(appointment).medicine("Paracetamol 500mg")
                        .dosage("1 Tablet").timeOfDay("MORNING").instruction("After Food").build(),
                MedicineReminder.builder().appointment(appointment).medicine("Paracetamol 500mg")
                        .dosage("1 Tablet").timeOfDay("NIGHT").instruction("After Food").build(),
                MedicineReminder.builder().appointment(appointment).medicine("Cetirizine 10mg")
                        .dosage("1 Tablet").timeOfDay("NIGHT").instruction("After Food").build(),
                MedicineReminder.builder().appointment(appointment).medicine("Vitamin C 500mg")
                        .dosage("1 Tablet").timeOfDay("MORNING").instruction("After Food").build()));
    }

    private ReminderResponse toResponse(MedicineReminder reminder) {
        return new ReminderResponse(
                reminder.getId(),
                reminder.getAppointment().getId(),
                reminder.getMedicine(),
                reminder.getDosage(),
                reminder.getTimeOfDay(),
                reminder.getInstruction());
    }
}
