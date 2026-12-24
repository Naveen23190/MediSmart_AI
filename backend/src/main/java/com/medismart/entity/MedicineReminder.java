package com.medismart.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** e.g. "Morning - 1 Tablet After Food". */
@Entity
@Table(name = "medicine_reminders")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MedicineReminder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "appointment_id", nullable = false)
    private Appointment appointment;

    @Column(nullable = false, length = 120)
    private String medicine;

    @Column(length = 80)
    private String dosage;

    /** MORNING / AFTERNOON / NIGHT / ANY. */
    @Column(name = "time_of_day", length = 30)
    private String timeOfDay;

    /** "After Food" / "Before Food". */
    @Column(length = 60)
    private String instruction;
}
