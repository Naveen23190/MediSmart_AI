package com.medismart.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.medismart.entity.MedicineReminder;

public interface MedicineReminderRepository extends JpaRepository<MedicineReminder, Long> {

    List<MedicineReminder> findByAppointmentId(Long appointmentId);

    boolean existsByAppointmentId(Long appointmentId);
}
