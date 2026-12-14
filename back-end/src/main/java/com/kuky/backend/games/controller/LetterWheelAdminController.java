package com.kuky.backend.games.controller;

import com.kuky.backend.games.dto.LetterWheelAdminResponse;
import com.kuky.backend.games.dto.MoveLetterWheelRequest;
import com.kuky.backend.games.dto.SaveLetterWheelRequest;
import com.kuky.backend.games.service.LetterWheelAdminService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** Teacher-only: everything under {@code /api/v1/admin/**} requires ADMIN (see SecurityConfig). */
@RestController
@RequestMapping("/api/v1/admin/games/letter-wheel/wheels")
public class LetterWheelAdminController {

    private final LetterWheelAdminService service;

    public LetterWheelAdminController(LetterWheelAdminService service) {
        this.service = service;
    }

    @GetMapping
    public List<LetterWheelAdminResponse> list() {
        return service.list();
    }

    @GetMapping("/{id}")
    public LetterWheelAdminResponse get(@PathVariable UUID id) {
        return service.get(id);
    }

    @PostMapping
    public ResponseEntity<LetterWheelAdminResponse> create(@Valid @RequestBody SaveLetterWheelRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(req));
    }

    @PutMapping("/{id}")
    public LetterWheelAdminResponse update(@PathVariable UUID id, @Valid @RequestBody SaveLetterWheelRequest req) {
        return service.update(id, req);
    }

    @PutMapping("/{id}/position")
    public List<LetterWheelAdminResponse> move(@PathVariable UUID id, @Valid @RequestBody MoveLetterWheelRequest req) {
        return service.move(id, req.position());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
