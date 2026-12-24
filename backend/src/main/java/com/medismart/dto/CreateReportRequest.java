package com.medismart.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateReportRequest(
        @NotNull(message = "is required") Long patientId,
        @NotBlank(message = "is required") String reportText) {
}
