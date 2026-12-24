package com.medismart.dto;

public record ReminderResponse(
        Long id,
        Long appointmentId,
        String medicine,
        String dosage,
        String timeOfDay,
        String instruction) {
}
