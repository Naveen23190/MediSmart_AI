package com.medismart.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import com.medismart.dto.AppointmentResponse;
import com.medismart.dto.BookAppointmentRequest;
import com.medismart.dto.QueueResponse;
import com.medismart.entity.Appointment;
import com.medismart.entity.AppointmentStatus;
import com.medismart.entity.Doctor;
import com.medismart.entity.Patient;
import com.medismart.exception.ResourceNotFoundException;
import com.medismart.repository.AppointmentRepository;
import com.medismart.repository.DoctorRepository;
import com.medismart.repository.PatientRepository;

/**
 * Booking + queue behaviour, using the real {@link TokenService} and mocked repositories.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("AppointmentService - booking and queue movement")
class AppointmentServiceTest {

    private static final LocalDate TODAY = LocalDate.now();

    @Mock
    private AppointmentRepository appointmentRepository;
    @Mock
    private PatientRepository patientRepository;
    @Mock
    private DoctorRepository doctorRepository;
    @Mock
    private AiService aiService;

    private AppointmentService appointmentService;

    private Patient patient;
    private Doctor doctor;

    @BeforeEach
    void setUp() {
        appointmentService = new AppointmentService(
                appointmentRepository, patientRepository, doctorRepository, new TokenService(), aiService);
        ReflectionTestUtils.setField(appointmentService, "avgMinutesPerPatient", 8);

        patient = Patient.builder().id(1L).name("Ravi Verma").age(34).gender("MALE").phone("9876543210").build();
        doctor = Doctor.builder().id(1L).name("Dr. Ramesh Kumar").specialization("General Physician")
                .fee(new BigDecimal("500")).available(true).build();
    }

    @Test
    @DisplayName("booking allocates lastToken + 1 and stores the AI summary")
    void bookAllocatesTheNextToken() {
        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient));
        when(doctorRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(doctor));
        when(aiService.summarizeSymptoms("Fever 101F for 2 days, Cough, Headache"))
                .thenReturn("Patient reports fever and cough for 2 days. Possible viral fever, suggest CBC.");
        when(appointmentRepository.findFirstByDoctorIdAndAppointmentDateOrderByTokenNoDesc(1L, TODAY))
                .thenReturn(Optional.of(token(12, AppointmentStatus.IN_CONSULTATION)));
        when(appointmentRepository.saveAndFlush(any(Appointment.class))).thenAnswer(invocation -> {
            Appointment saved = invocation.getArgument(0);
            saved.setId(99L);
            return saved;
        });
        when(appointmentRepository.findByDoctorIdAndAppointmentDateOrderByTokenNoAsc(1L, TODAY))
                .thenReturn(List.of(token(12, AppointmentStatus.IN_CONSULTATION), token(13, AppointmentStatus.WAITING)));

        AppointmentResponse response = appointmentService.book(
                new BookAppointmentRequest(1L, 1L, "Fever 101F for 2 days, Cough, Headache"));

        assertThat(response.tokenNo()).isEqualTo(13);
        assertThat(response.status()).isEqualTo("WAITING");
        assertThat(response.currentToken()).isEqualTo(12);
        assertThat(response.position()).isZero();
        assertThat(response.aiSummary()).contains("viral fever");
        assertThat(response.doctorName()).isEqualTo("Dr. Ramesh Kumar");
    }

    @Test
    @DisplayName("first token of the day is 1 and no AI call is made without symptoms")
    void bookStartsAtTokenOneWhenQueueIsEmpty() {
        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient));
        when(doctorRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(doctor));
        when(appointmentRepository.findFirstByDoctorIdAndAppointmentDateOrderByTokenNoDesc(1L, TODAY))
                .thenReturn(Optional.empty());
        when(appointmentRepository.saveAndFlush(any(Appointment.class))).thenAnswer(invocation -> {
            Appointment saved = invocation.getArgument(0);
            saved.setId(100L);
            return saved;
        });
        when(appointmentRepository.findByDoctorIdAndAppointmentDateOrderByTokenNoAsc(1L, TODAY))
                .thenReturn(List.of(token(1, AppointmentStatus.WAITING)));

        AppointmentResponse response = appointmentService.book(new BookAppointmentRequest(1L, 1L, null));

        assertThat(response.tokenNo()).isEqualTo(1);
        assertThat(response.aiSummary()).isNull();
        verify(aiService, never()).summarizeSymptoms(any());
    }

    @Test
    @DisplayName("booking fails clearly for an unknown doctor")
    void bookFailsForUnknownDoctor() {
        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient));
        when(doctorRepository.findByIdForUpdate(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> appointmentService.book(new BookAppointmentRequest(1L, 99L, "fever")))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Doctor");
    }

    @Test
    @DisplayName("booking is rejected when the doctor is unavailable")
    void bookFailsWhenDoctorUnavailable() {
        doctor.setAvailable(false);
        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient));
        when(doctorRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(doctor));

        assertThatThrownBy(() -> appointmentService.book(new BookAppointmentRequest(1L, 1L, "fever")))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("not available");
    }

    @Test
    @DisplayName("'NEXT' closes the current patient and calls the next waiting token")
    void nextMovesTheQueueForward() {
        Appointment current = token(3, AppointmentStatus.IN_CONSULTATION);
        Appointment waiting = token(4, AppointmentStatus.WAITING);

        when(appointmentRepository.findById(20L)).thenReturn(Optional.of(current));
        when(appointmentRepository.findFirstByDoctorIdAndAppointmentDateAndStatusOrderByTokenNoAsc(1L, TODAY, AppointmentStatus.IN_CONSULTATION))
                .thenReturn(Optional.of(current));
        when(appointmentRepository.findFirstByDoctorIdAndAppointmentDateAndStatusOrderByTokenNoAsc(1L, TODAY, AppointmentStatus.WAITING))
                .thenReturn(Optional.of(waiting));
        when(doctorRepository.findById(1L)).thenReturn(Optional.of(doctor));
        when(appointmentRepository.findByDoctorIdAndAppointmentDateOrderByTokenNoAsc(1L, TODAY))
                .thenReturn(List.of(token(2, AppointmentStatus.DONE), current, waiting));
        when(appointmentRepository.countByDoctorIdAndAppointmentDateAndStatus(1L, TODAY, AppointmentStatus.WAITING)).thenReturn(1L);
        when(appointmentRepository.countByDoctorIdAndAppointmentDateAndStatus(1L, TODAY, AppointmentStatus.DONE)).thenReturn(2L);

        QueueResponse queue = appointmentService.next(20L);

        assertThat(current.getStatus()).isEqualTo(AppointmentStatus.DONE);
        assertThat(current.getCompletedAt()).isNotNull();
        assertThat(waiting.getStatus()).isEqualTo(AppointmentStatus.IN_CONSULTATION);
        assertThat(queue.waitingCount()).isEqualTo(1L);
        assertThat(queue.doneCount()).isEqualTo(2L);
    }

    @Test
    @DisplayName("'NEXT' on the first patient of the day starts their consultation")
    void nextStartsTheFirstConsultation() {
        Appointment first = token(1, AppointmentStatus.WAITING);
        first.setId(20L);

        when(appointmentRepository.findById(20L)).thenReturn(Optional.of(first));
        when(appointmentRepository.findFirstByDoctorIdAndAppointmentDateAndStatusOrderByTokenNoAsc(1L, TODAY, AppointmentStatus.IN_CONSULTATION))
                .thenReturn(Optional.empty());
        when(doctorRepository.findById(1L)).thenReturn(Optional.of(doctor));
        when(appointmentRepository.findByDoctorIdAndAppointmentDateOrderByTokenNoAsc(1L, TODAY))
                .thenReturn(List.of(first));
        when(appointmentRepository.countByDoctorIdAndAppointmentDateAndStatus(1L, TODAY, AppointmentStatus.WAITING)).thenReturn(0L);
        when(appointmentRepository.countByDoctorIdAndAppointmentDateAndStatus(1L, TODAY, AppointmentStatus.DONE)).thenReturn(0L);

        appointmentService.next(20L);

        assertThat(first.getStatus()).isEqualTo(AppointmentStatus.IN_CONSULTATION);
    }

    @Test
    @DisplayName("the saved appointment keeps patient, doctor, date and token")
    void bookingPersistsTheRightEntity() {
        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient));
        when(doctorRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(doctor));
        when(appointmentRepository.findFirstByDoctorIdAndAppointmentDateOrderByTokenNoDesc(1L, TODAY))
                .thenReturn(Optional.of(token(4, AppointmentStatus.DONE)));
        when(appointmentRepository.saveAndFlush(any(Appointment.class))).thenAnswer(invocation -> {
            Appointment saved = invocation.getArgument(0);
            saved.setId(77L);
            return saved;
        });
        when(appointmentRepository.findByDoctorIdAndAppointmentDateOrderByTokenNoAsc(1L, TODAY))
                .thenReturn(List.of(token(4, AppointmentStatus.DONE), token(5, AppointmentStatus.WAITING)));

        appointmentService.book(new BookAppointmentRequest(1L, 1L, "cough since 3 days"));

        ArgumentCaptor<Appointment> captor = ArgumentCaptor.forClass(Appointment.class);
        verify(appointmentRepository).saveAndFlush(captor.capture());
        Appointment saved = captor.getValue();

        assertThat(saved.getPatient()).isEqualTo(patient);
        assertThat(saved.getDoctor()).isEqualTo(doctor);
        assertThat(saved.getTokenNo()).isEqualTo(5);
        assertThat(saved.getAppointmentDate()).isEqualTo(TODAY);
        assertThat(saved.getStatus()).isEqualTo(AppointmentStatus.WAITING);
    }

    private Appointment token(int tokenNo, AppointmentStatus status) {
        return Appointment.builder()
                .doctor(doctor)
                .patient(patient)
                .tokenNo(tokenNo)
                .status(status)
                .appointmentDate(TODAY)
                .build();
    }
}
