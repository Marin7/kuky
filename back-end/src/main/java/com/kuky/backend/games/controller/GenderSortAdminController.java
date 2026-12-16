package com.kuky.backend.games.controller;

import com.kuky.backend.games.dto.GenderSortAdminResponse;
import com.kuky.backend.games.dto.MoveGenderSortSetRequest;
import com.kuky.backend.games.dto.SaveGenderSortSetRequest;
import com.kuky.backend.games.service.GenderSortAdminService;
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

/**
 * "¿El o la?" word sets (spec 093). Teacher-only: everything under {@code /api/v1/admin/**}
 * requires ADMIN (see SecurityConfig).
 */
@RestController
@RequestMapping("/api/v1/admin/games/gender-sort/sets")
public class GenderSortAdminController {

    private final GenderSortAdminService service;

    public GenderSortAdminController(GenderSortAdminService service) {
        this.service = service;
    }

    @GetMapping
    public List<GenderSortAdminResponse> list() {
        return service.list();
    }

    @GetMapping("/{id}")
    public GenderSortAdminResponse get(@PathVariable UUID id) {
        return service.get(id);
    }

    @PostMapping
    public ResponseEntity<GenderSortAdminResponse> create(@Valid @RequestBody SaveGenderSortSetRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(req));
    }

    @PutMapping("/{id}")
    public GenderSortAdminResponse update(@PathVariable UUID id, @Valid @RequestBody SaveGenderSortSetRequest req) {
        return service.update(id, req);
    }

    @PutMapping("/{id}/position")
    public List<GenderSortAdminResponse> move(@PathVariable UUID id, @Valid @RequestBody MoveGenderSortSetRequest req) {
        return service.move(id, req.position());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
