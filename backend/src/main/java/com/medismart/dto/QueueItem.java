package com.medismart.dto;

/** One row of the doctor's today queue. */
public record QueueItem(
        Long id,
        Integer tokenNo,
        String patientName,
        Integer patientAge,
        String patientGender,
        String status,
        String symptoms,
        String aiSummary,
        int position,
        int etaMinutes) {
}
