package com.medismart.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** One token, seen from the patient's point of view (drives the OPD token slip). */
public record AppointmentResponse(
        Long id,
        Integer tokenNo,
        Long patientId,
        String patientName,
        Integer patientAge,
        String patientGender,
        String patientPhone,
        Long doctorId,
        String doctorName,
        String doctorSpecialization,
        String doctorRoom,
        BigDecimal doctorFee,
        String status,
        String symptoms,
        String aiSummary,
        LocalDate appointmentDate,
        /** When the token was booked. */
        LocalDateTime bookedAt,
        /** How many patients are still ahead of this token. */
        int position,
        /** Approximate waiting time in minutes. */
        int etaMinutes,
        /** Token currently being served by the doctor (0 if none yet). */
        int currentToken) {
}
