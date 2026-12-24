package com.medismart.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.medismart.dto.BillRequest;
import com.medismart.dto.BillResponse;
import com.medismart.dto.ReminderResponse;
import com.medismart.entity.Appointment;
import com.medismart.entity.Bill;
import com.medismart.entity.Doctor;
import com.medismart.entity.Patient;
import com.medismart.exception.ResourceNotFoundException;
import com.medismart.repository.AppointmentRepository;
import com.medismart.repository.BillRepository;
import com.medismart.repository.MedicineReminderRepository;
import com.medismart.util.AmountInWords;

import lombok.RequiredArgsConstructor;

/** Consultation fee + test charges + GST. */
@Service
@RequiredArgsConstructor
public class BillService {

    private final BillRepository billRepository;
    private final AppointmentRepository appointmentRepository;
    private final MedicineReminderRepository reminderRepository;
    private final ReminderService reminderService;

    @Value("${medismart.billing.gst-rate:18}")
    private BigDecimal gstRate;

    @Transactional
    public BillResponse generate(BillRequest request) {
        Appointment appointment = appointmentRepository.findById(request.appointmentId())
                .orElseThrow(() -> ResourceNotFoundException.of("Appointment", request.appointmentId()));

        BigDecimal consultationFee = appointment.getDoctor().getFee() == null
                ? BigDecimal.ZERO
                : appointment.getDoctor().getFee();
        BigDecimal testCharge = request.testCharge() == null ? BigDecimal.ZERO : request.testCharge();

        BigDecimal taxable = consultationFee.add(testCharge);
        BigDecimal gstAmount = taxable.multiply(gstRate).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        BigDecimal total = taxable.add(gstAmount);

        // Re-generating a bill for the same token just updates it.
        Bill bill = billRepository.findByAppointmentId(appointment.getId())
                .orElseGet(() -> Bill.builder().appointment(appointment).build());
        if (bill.getInvoiceNo() == null) {
            bill.setInvoiceNo(invoiceNumber(appointment));
        }
        bill.setConsultationFee(consultationFee);
        bill.setTestCharge(testCharge);
        bill.setGstRate(gstRate);
        bill.setGstAmount(gstAmount);
        bill.setTotalAmount(total);
        Bill saved = billRepository.save(bill);

        // Demo convenience: give every new bill a sample prescription to show off reminders.
        reminderService.seedSamplePrescriptionIfEmpty(appointment);

        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public BillResponse findByAppointment(Long appointmentId) {
        Bill bill = billRepository.findByAppointmentId(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("No bill generated yet for appointment: " + appointmentId));
        return toResponse(bill);
    }

    @Transactional(readOnly = true)
    public List<ReminderResponse> reminders(Long appointmentId) {
        return reminderRepository.findByAppointmentId(appointmentId)
                .stream()
                .map(r -> new ReminderResponse(r.getId(), r.getAppointment().getId(), r.getMedicine(),
                        r.getDosage(), r.getTimeOfDay(), r.getInstruction()))
                .toList();
    }

    /** Sequential-looking invoice number, stable for a given appointment, e.g. {@code INV-20261224-00042}. */
    private String invoiceNumber(Appointment appointment) {
        LocalDate date = appointment.getAppointmentDate() != null ? appointment.getAppointmentDate() : LocalDate.now();
        return "INV-%s-%05d".formatted(date.format(DateTimeFormatter.BASIC_ISO_DATE), appointment.getId());
    }

    private BillResponse toResponse(Bill bill) {
        Appointment appointment = bill.getAppointment();
        Patient patient = appointment.getPatient();
        Doctor doctor = appointment.getDoctor();
        return new BillResponse(
                bill.getId(),
                appointment.getId(),
                bill.getInvoiceNo(),
                bill.getCreatedAt(),
                appointment.getTokenNo(),
                patient.getName(),
                patient.getAge(),
                patient.getGender(),
                patient.getPhone(),
                doctor.getName(),
                doctor.getSpecialization(),
                doctor.getRoom(),
                bill.getConsultationFee(),
                bill.getTestCharge(),
                bill.getGstRate(),
                bill.getGstAmount(),
                bill.getTotalAmount(),
                AmountInWords.format(bill.getTotalAmount()),
                bill.getCreatedAt());
    }
}
