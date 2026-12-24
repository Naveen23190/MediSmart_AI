package com.medismart.dto;

import jakarta.validation.constraints.NotNull;

/** Body of POST /api/appointments/book */
public record BookAppointmentRequest(
        @NotNull(message = "is required") Long patientId,
        @NotNull(message = "is required") Long doctorId,
        String symptoms) {
}
