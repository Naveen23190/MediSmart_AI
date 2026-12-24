package com.medismart.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import lombok.Getter;
import lombok.Setter;

/**
 * The hospital's identity as printed on real-world documents (OPD token slip and
 * GST tax invoice). Values come from the {@code medismart.hospital.*} block so the
 * branding can be changed without touching code.
 */
@Component
@ConfigurationProperties(prefix = "medismart.hospital")
@Getter
@Setter
public class HospitalProperties {

    private String name = "MediSmart Multispeciality Hospital";
    private String tagline = "Smart Care. Smarter Tokens.";
    private String address = "Plot 24, Health City, Sector 18, New Delhi - 110001";
    private String phone = "+91 11 4567 8900";
    private String email = "care@medismart.ai";
    private String gstin = "07AABCM1234F1Z5";
    private String registrationNo = "DL-HOSP-2024-7781";
    private String emergencyPhone = "+91 11 4567 8911";
}
