package com.medismart.dto;

/** Hospital identity shown in the app header, token slip and tax invoice. */
public record HospitalResponse(
        String name,
        String tagline,
        String address,
        String phone,
        String email,
        String gstin,
        String registrationNo,
        String emergencyPhone) {
}
