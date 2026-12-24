package com.medismart.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.medismart.config.HospitalProperties;
import com.medismart.dto.HospitalResponse;

import lombok.RequiredArgsConstructor;

/** Hospital identity used to brand the token slip and the tax invoice. */
@RestController
@RequestMapping("/api/hospital")
@RequiredArgsConstructor
public class HospitalController {

    private final HospitalProperties hospital;

    @GetMapping
    public HospitalResponse details() {
        return new HospitalResponse(
                hospital.getName(),
                hospital.getTagline(),
                hospital.getAddress(),
                hospital.getPhone(),
                hospital.getEmail(),
                hospital.getGstin(),
                hospital.getRegistrationNo(),
                hospital.getEmergencyPhone());
    }
}
