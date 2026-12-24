package com.medismart.config;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import com.medismart.entity.Appointment;
import com.medismart.entity.AppointmentStatus;
import com.medismart.entity.Doctor;
import com.medismart.entity.Patient;
import com.medismart.repository.AppointmentRepository;
import com.medismart.repository.DoctorRepository;
import com.medismart.repository.PatientRepository;
import com.medismart.service.AiService;

import lombok.RequiredArgsConstructor;

/**
 * Seeds 3 doctors, 10 patients and a small "today" queue so the demo works
 * the moment the app starts. Runs only when the tables are empty.
 */
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final DoctorRepository doctorRepository;
    private final PatientRepository patientRepository;
    private final AppointmentRepository appointmentRepository;
    private final AiService aiService;

    @Value("${medismart.seed.enabled:true}")
    private boolean seedEnabled;

    @Override
    public void run(String... args) {
        if (!seedEnabled) {
            return;
        }
        if (doctorRepository.count() > 0 || patientRepository.count() > 0) {
            log.info("Demo data already present - skipping seed.");
            return;
        }

        List<Doctor> doctors = doctorRepository.saveAll(List.of(
                Doctor.builder().name("Dr. Ramesh Kumar").specialization("General Physician").fee(new BigDecimal("500")).available(true).room("OPD-1").build(),
                Doctor.builder().name("Dr. Priya Sharma").specialization("Pediatrician").fee(new BigDecimal("600")).available(true).room("OPD-2").build(),
                Doctor.builder().name("Dr. Arun Mehta").specialization("Cardiologist").fee(new BigDecimal("900")).available(true).room("OPD-3").build()));

        List<Patient> patients = patientRepository.saveAll(List.of(
                Patient.builder().name("Ravi Verma").phone("9876543210").age(34).gender("MALE").build(),
                Patient.builder().name("Sunita Devi").phone("9876543211").age(29).gender("FEMALE").build(),
                Patient.builder().name("Amit Patel").phone("9876543212").age(45).gender("MALE").build(),
                Patient.builder().name("Neha Singh").phone("9876543213").age(31).gender("FEMALE").build(),
                Patient.builder().name("Mohammed Irfan").phone("9876543214").age(52).gender("MALE").build(),
                Patient.builder().name("Kavya Reddy").phone("9876543215").age(26).gender("FEMALE").build(),
                Patient.builder().name("Suresh Nair").phone("9876543216").age(60).gender("MALE").build(),
                Patient.builder().name("Anita Joshi").phone("9876543217").age(38).gender("FEMALE").build(),
                Patient.builder().name("Vikram Rao").phone("9876543218").age(41).gender("MALE").build(),
                Patient.builder().name("Pooja Gupta").phone("9876543219").age(23).gender("FEMALE").build()));

        seedTodayQueue(doctors.get(0), patients);

        log.info("Seeded {} doctors, {} patients and today's demo queue.", doctors.size(), patients.size());
    }

    /** Doctor #1 already has 2 DONE, 1 in consultation and 3 waiting - a realistic live queue. */
    private void seedTodayQueue(Doctor doctor, List<Patient> patients) {
        LocalDate today = LocalDate.now();
        String[] symptoms = {
                "Fever 101F for 2 days, cough and headache",
                "Body ache and sore throat since yesterday",
                "Loose motions and stomach pain since morning",
                "High fever with chills for 3 days",
                "Cough with cold since 4 days",
                "Headache and giddiness since 2 days"
        };
        AppointmentStatus[] statuses = {
                AppointmentStatus.DONE,
                AppointmentStatus.DONE,
                AppointmentStatus.IN_CONSULTATION,
                AppointmentStatus.WAITING,
                AppointmentStatus.WAITING,
                AppointmentStatus.WAITING
        };

        for (int i = 0; i < symptoms.length; i++) {
            appointmentRepository.save(Appointment.builder()
                    .doctor(doctor)
                    .patient(patients.get(i))
                    .tokenNo(i + 1)
                    .status(statuses[i])
                    .symptoms(symptoms[i])
                    .aiSummary(aiService.summarizeSymptoms(symptoms[i]))
                    .appointmentDate(today)
                    .build());
        }
    }
}
