package com.medismart.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.medismart.entity.Bill;

public interface BillRepository extends JpaRepository<Bill, Long> {

    Optional<Bill> findByAppointmentId(Long appointmentId);
}
