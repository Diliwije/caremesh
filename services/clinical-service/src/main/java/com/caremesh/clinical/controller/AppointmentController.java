package com.caremesh.clinical.controller;

import com.caremesh.clinical.config.RabbitMQConfig;
import com.caremesh.clinical.model.Appointment;
import com.caremesh.clinical.repository.AppointmentRepository;
import jakarta.validation.Valid;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/appointments")
@CrossOrigin(origins = "*")
public class AppointmentController {

    private final AppointmentRepository repository;
    private final RabbitTemplate rabbitTemplate;

    public AppointmentController(AppointmentRepository repository, RabbitTemplate rabbitTemplate) {
        this.repository = repository;
        this.rabbitTemplate = rabbitTemplate;
    }

    @GetMapping
    public List<Appointment> getAll() {
        return repository.findAll();
    }

    @GetMapping("/patient/{patientId}")
    public List<Appointment> getByPatient(@PathVariable String patientId) {
        return repository.findByPatientIdOrderByAppointmentTimeDesc(patientId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Appointment book(@Valid @RequestBody Appointment appointment) {
        Appointment saved = repository.save(appointment);

        Map<String, Object> event = Map.of(
                "userId", saved.getPatientId(),
                "eventType", "APPOINTMENT_BOOKED",
                "message", "Appointment booked with " + saved.getDoctorName() + " at " + saved.getClinicName()
        );
        rabbitTemplate.convertAndSend(RabbitMQConfig.NOTIFICATIONS_QUEUE, event);

        return saved;
    }
}