package com.medismart.dto;

import java.util.List;

/** Live queue status for a doctor (returned by /today and /next). */
public record QueueResponse(
        Long doctorId,
        String doctorName,
        String specialization,
        int currentToken,
        int totalTokens,
        long waitingCount,
        long doneCount,
        int etaMinutesPerPatient,
        List<QueueItem> queue) {
}
