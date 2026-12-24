package com.medismart.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record ReminderRequest(
        @NotNull(message = "is required") Long appointmentId,
        @NotBlank(message = "is required") String medicine,
        String dosage,
        String timeOfDay,
        String instruction) {
}
