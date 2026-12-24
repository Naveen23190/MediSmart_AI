package com.medismart.dto;

import java.time.LocalDateTime;

public record ReportResponse(
        Long id,
        Long patientId,
        String patientName,
        String reportText,
        String aiExplanation,
        LocalDateTime createdAt) {
}
