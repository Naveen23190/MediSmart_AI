package com.medismart.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * A GST tax invoice: hospital branding plus the full patient / doctor / amount breakdown
 * needed to print a real-world bill.
 */
public record BillResponse(
        Long id,
        Long appointmentId,
        String invoiceNo,
        LocalDateTime invoiceDate,
        Integer tokenNo,
        String patientName,
        Integer patientAge,
        String patientGender,
        String patientPhone,
        String doctorName,
        String doctorSpecialization,
        String doctorRoom,
        BigDecimal consultationFee,
        BigDecimal testCharge,
        BigDecimal gstRate,
        BigDecimal gstAmount,
        BigDecimal totalAmount,
        String amountInWords,
        LocalDateTime createdAt) {
}
