package com.medismart.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.medismart.entity.Report;

public interface ReportRepository extends JpaRepository<Report, Long> {

    List<Report> findByPatientIdOrderByCreatedAtDesc(Long patientId);
}
