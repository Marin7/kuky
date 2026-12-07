package com.kuky.backend.exams.controller;

import com.kuky.backend.exams.dto.AdminExamRegistrationResponse;
import com.kuky.backend.exams.dto.AdminExamSlotResponse;
import com.kuky.backend.exams.dto.ExamSlotRequest;
import com.kuky.backend.exams.dto.RegistrantRequest;
import com.kuky.backend.exams.service.ExamRegistrationService;
import com.kuky.backend.exams.service.ExamRegistrationsCsv;
import com.kuky.backend.exams.service.ExamSlotAdminService;
import com.kuky.backend.exams.service.ExamTimes;
import jakarta.validation.Valid;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** Teacher's exam management. ADMIN-only via the existing {@code /api/v1/admin/**} matcher. */
@RestController
@RequestMapping("/api/v1/admin/exams")
public class ExamAdminController {

    private final ExamSlotAdminService slotService;
    private final ExamRegistrationService registrationService;
    private final ExamTimes times;

    public ExamAdminController(ExamSlotAdminService slotService, ExamRegistrationService registrationService,
                               ExamTimes times) {
        this.slotService = slotService;
        this.registrationService = registrationService;
        this.times = times;
    }

    @GetMapping("/slots")
    public List<AdminExamSlotResponse> slots() {
        return slotService.list();
    }

    @PostMapping("/slots")
    @ResponseStatus(HttpStatus.CREATED)
    public AdminExamSlotResponse create(@Valid @RequestBody ExamSlotRequest request) {
        return slotService.create(request);
    }

    @PutMapping("/slots/{id}")
    public AdminExamSlotResponse update(@PathVariable UUID id, @Valid @RequestBody ExamSlotRequest request) {
        return slotService.update(id, request);
    }

    @DeleteMapping("/slots/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        slotService.delete(id);
    }

    @GetMapping("/slots/{id}/registrations")
    public List<AdminExamRegistrationResponse> registrations(@PathVariable UUID id) {
        return registrationService.listForSlot(id);
    }

    @PostMapping("/slots/{id}/registrations")
    @ResponseStatus(HttpStatus.CREATED)
    public AdminExamRegistrationResponse add(@PathVariable UUID id, @Valid @RequestBody RegistrantRequest request) {
        return registrationService.addByAdmin(id, request);
    }

    @DeleteMapping("/registrations/{registrationId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable UUID registrationId) {
        registrationService.removeByAdmin(registrationId);
    }

    @GetMapping("/slots/{id}/registrations.csv")
    public ResponseEntity<byte[]> csv(@PathVariable UUID id) {
        AdminExamSlotResponse slot = slotService.get(id);
        byte[] body = ExamRegistrationsCsv.build(registrationService.registrationsOf(id), times.zone());
        String filename = "examen-" + slot.date() + "-" + slot.time().replace(":", "") + ".csv";
        return ResponseEntity.ok()
                .contentType(new MediaType("text", "csv", java.nio.charset.StandardCharsets.UTF_8))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(filename).build().toString())
                .body(body);
    }
}
