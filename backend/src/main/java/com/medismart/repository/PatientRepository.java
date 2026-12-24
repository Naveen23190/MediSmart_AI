package com.medismart.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.medismart.entity.Patient;

public interface PatientRepository extends JpaRepository<Patient, Long> {
}
