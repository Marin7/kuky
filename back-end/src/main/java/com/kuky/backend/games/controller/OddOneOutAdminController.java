package com.kuky.backend.games.controller;

import com.kuky.backend.games.dto.MoveOddOneOutSetRequest;
import com.kuky.backend.games.dto.OddOneOutAdminResponse;
import com.kuky.backend.games.dto.SaveOddOneOutSetRequest;
import com.kuky.backend.games.service.OddOneOutAdminService;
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

/**
 * The teacher's sets of the game "El intruso" (spec 095). Teacher-only: everything under
 * {@code /api/v1/admin/**} requires ADMIN (see SecurityConfig).
 */
@RestController
@RequestMapping("/api/v1/admin/games/odd-one-out/sets")
public class OddOneOutAdminController {

    private final OddOneOutAdminService service;

    public OddOneOutAdminController(OddOneOutAdminService service) {
        this.service = service;
    }

    @GetMapping
    public List<OddOneOutAdminResponse> list() {
        return service.list();
    }

    @GetMapping("/{id}")
    public OddOneOutAdminResponse get(@PathVariable String id) {
        return service.get(id);
    }

    @PostMapping
    public ResponseEntity<OddOneOutAdminResponse> create(@Valid @RequestBody SaveOddOneOutSetRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(req));
    }

    @PutMapping("/{id}")
    public OddOneOutAdminResponse update(@PathVariable String id,
                                         @Valid @RequestBody SaveOddOneOutSetRequest req) {
        return service.update(id, req);
    }

    @PutMapping("/{id}/position")
    public List<OddOneOutAdminResponse> move(@PathVariable String id,
                                             @Valid @RequestBody MoveOddOneOutSetRequest req) {
        return service.move(id, req.position());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable String id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
