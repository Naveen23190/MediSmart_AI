package com.medismart.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.medismart.entity.Appointment;
import com.medismart.entity.AppointmentStatus;

import jakarta.persistence.LockModeType;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    List<Appointment> findByDoctorIdAndAppointmentDateOrderByTokenNoAsc(Long doctorId, LocalDate appointmentDate);

    /**
     * Last issued token for a doctor on a given day.
     * Row is locked (SELECT ... FOR UPDATE) so two simultaneous bookings cannot
     * read the same "last token" value.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Appointment> findFirstByDoctorIdAndAppointmentDateOrderByTokenNoDesc(Long doctorId,
                                                                                  LocalDate appointmentDate);

    Optional<Appointment> findFirstByDoctorIdAndAppointmentDateAndStatusOrderByTokenNoAsc(Long doctorId,
                                                                                          LocalDate appointmentDate,
                                                                                          AppointmentStatus status);

    List<Appointment> findByPatientIdAndAppointmentDateOrderByTokenNoAsc(Long patientId, LocalDate appointmentDate);

    List<Appointment> findByPatientIdOrderByAppointmentDateDescTokenNoDesc(Long patientId);

    long countByDoctorIdAndAppointmentDateAndStatus(Long doctorId, LocalDate appointmentDate, AppointmentStatus status);

    long countByDoctorIdAndAppointmentDate(Long doctorId, LocalDate appointmentDate);

    /** Highest token issued for a doctor on a day (0 when the queue is empty). */
    @Query("select coalesce(max(a.tokenNo), 0) from Appointment a "
            + "where a.doctor.id = :doctorId and a.appointmentDate = :date")
    int findMaxToken(@Param("doctorId") Long doctorId, @Param("date") LocalDate date);
}
