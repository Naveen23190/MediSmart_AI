package com.medismart.dto;

import jakarta.validation.constraints.NotBlank;

public record ReportExplainRequest(
        @NotBlank(message = "is required") String reportText) {
}
