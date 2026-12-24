package com.medismart.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.NotNull;

public record BillRequest(
        @NotNull(message = "is required") Long appointmentId,
        BigDecimal testCharge) {
}
