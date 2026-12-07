package com.kuky.backend.exams.controller;

import com.kuky.backend.config.ClientIp;
import com.kuky.backend.exams.dto.MoveRequest;
import com.kuky.backend.exams.dto.OwnRegistrationResponse;
import com.kuky.backend.exams.dto.PublicExamSlotResponse;
import com.kuky.backend.exams.dto.RegisterRequest;
import com.kuky.backend.exams.dto.RegistrationConfirmationResponse;
import com.kuky.backend.exams.service.ExamRegistrationService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Account-less university exam registration (specs/058-exam-registration). {@code permitAll()}
 * in {@code SecurityConfig}; responses never carry another registrant's data (FR-004).
 */
@RestController
@RequestMapping("/api/v1/exams")
public class ExamPublicController {

    private final ExamRegistrationService service;

    public ExamPublicController(ExamRegistrationService service) {
        this.service = service;
    }

    @GetMapping("/slots")
    public List<PublicExamSlotResponse> slots() {
        return service.listUpcomingSlots();
    }

    @PostMapping("/registrations")
    @ResponseStatus(HttpStatus.CREATED)
    public RegistrationConfirmationResponse register(@Valid @RequestBody RegisterRequest request,
                                                     HttpServletRequest httpRequest) {
        return service.registerPublic(request, ClientIp.of(httpRequest));
    }

    @GetMapping("/registrations/{token}")
    public OwnRegistrationResponse own(@PathVariable String token) {
        return service.findOwn(token);
    }

    @DeleteMapping("/registrations/{token}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@PathVariable String token) {
        service.cancelOwn(token);
    }

    @PostMapping("/registrations/{token}/move")
    public OwnRegistrationResponse move(@PathVariable String token, @Valid @RequestBody MoveRequest request,
                                        HttpServletRequest httpRequest) {
        return service.moveOwn(token, request.slotId(), ClientIp.of(httpRequest));
    }
}
