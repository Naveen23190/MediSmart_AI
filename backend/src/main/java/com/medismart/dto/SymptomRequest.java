package com.medismart.dto;

import jakarta.validation.constraints.NotBlank;

public record SymptomRequest(
        @NotBlank(message = "is required") String symptoms) {
}
