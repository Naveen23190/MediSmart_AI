package com.medismart.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.medismart.dto.BillRequest;
import com.medismart.dto.BillResponse;
import com.medismart.dto.ReminderResponse;
import com.medismart.service.BillService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/bills")
@RequiredArgsConstructor
public class BillController {

    private final BillService billService;

    /** Consultation fee + test charges + GST. */
    @PostMapping("/generate")
    public ResponseEntity<BillResponse> generate(@Valid @RequestBody BillRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(billService.generate(request));
    }

    @GetMapping("/appointment/{appointmentId}")
    public BillResponse byAppointment(@PathVariable Long appointmentId) {
        return billService.findByAppointment(appointmentId);
    }

    /** Medicine reminder list attached to the token. */
    @GetMapping("/appointment/{appointmentId}/reminders")
    public List<ReminderResponse> reminders(@PathVariable Long appointmentId) {
        return billService.reminders(appointmentId);
    }
}
