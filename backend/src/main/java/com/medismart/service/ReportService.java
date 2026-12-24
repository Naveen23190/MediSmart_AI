package com.medismart.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.medismart.dto.CreateReportRequest;
import com.medismart.dto.ReportResponse;
import com.medismart.entity.Patient;
import com.medismart.entity.Report;
import com.medismart.exception.ResourceNotFoundException;
import com.medismart.repository.PatientRepository;
import com.medismart.repository.ReportRepository;

import lombok.RequiredArgsConstructor;

/** Stores a patient's report together with its AI explanation. */
@Service
@RequiredArgsConstructor
public class ReportService {

    private final ReportRepository reportRepository;
    private final PatientRepository patientRepository;
    private final AiService aiService;

    @Transactional
    public ReportResponse create(CreateReportRequest request) {
        Patient patient = patientRepository.findById(request.patientId())
                .orElseThrow(() -> ResourceNotFoundException.of("Patient", request.patientId()));

        Report report = Report.builder()
                .patient(patient)
                .reportText(request.reportText().trim())
                .aiExplanation(aiService.explainReport(request.reportText()))
                .build();

        return toResponse(reportRepository.save(report));
    }

    @Transactional(readOnly = true)
    public List<ReportResponse> reportsOfPatient(Long patientId) {
        if (!patientRepository.existsById(patientId)) {
            throw ResourceNotFoundException.of("Patient", patientId);
        }
        return reportRepository.findByPatientIdOrderByCreatedAtDesc(patientId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private ReportResponse toResponse(Report report) {
        return new ReportResponse(
                report.getId(),
                report.getPatient().getId(),
                report.getPatient().getName(),
                report.getReportText(),
                report.getAiExplanation(),
                report.getCreatedAt());
    }
}
