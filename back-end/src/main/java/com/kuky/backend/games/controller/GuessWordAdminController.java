package com.kuky.backend.games.controller;

import com.kuky.backend.games.dto.GuessWordAdminResponse;
import com.kuky.backend.games.dto.MoveGuessWordRequest;
import com.kuky.backend.games.dto.SaveGuessWordRequest;
import com.kuky.backend.games.service.GuessWordAdminService;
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
@RequestMapping("/api/v1/admin/games/guess-word/words")
public class GuessWordAdminController {

    private final GuessWordAdminService service;

    public GuessWordAdminController(GuessWordAdminService service) {
        this.service = service;
    }

    @GetMapping
    public List<GuessWordAdminResponse> list() {
        return service.list();
    }

    @PostMapping
    public ResponseEntity<GuessWordAdminResponse> create(@Valid @RequestBody SaveGuessWordRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(req));
    }

    @PutMapping("/{id}")
    public GuessWordAdminResponse update(@PathVariable UUID id, @Valid @RequestBody SaveGuessWordRequest req) {
        return service.update(id, req);
    }

    @PutMapping("/{id}/position")
    public List<GuessWordAdminResponse> move(@PathVariable UUID id, @Valid @RequestBody MoveGuessWordRequest req) {
        return service.move(id, req.position());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
