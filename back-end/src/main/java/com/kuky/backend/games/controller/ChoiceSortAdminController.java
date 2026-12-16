package com.kuky.backend.games.controller;

import com.kuky.backend.games.dto.ChoiceSortAdminResponse;
import com.kuky.backend.games.dto.MoveChoiceSortSetRequest;
import com.kuky.backend.games.dto.SaveChoiceSortSetRequest;
import com.kuky.backend.games.service.ChoiceSortAdminService;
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
 * The teacher's sets of one kind of the two-box sorting game (specs 093, 094). Teacher-only:
 * everything under {@code /api/v1/admin/**} requires ADMIN (see SecurityConfig).
 */
@RestController
@RequestMapping("/api/v1/admin/games/choice-sort/{kind}/sets")
public class ChoiceSortAdminController {

    private final ChoiceSortAdminService service;

    public ChoiceSortAdminController(ChoiceSortAdminService service) {
        this.service = service;
    }

    @GetMapping
    public List<ChoiceSortAdminResponse> list(@PathVariable String kind) {
        return service.list(kind);
    }

    @GetMapping("/{id}")
    public ChoiceSortAdminResponse get(@PathVariable String kind, @PathVariable String id) {
        return service.get(kind, id);
    }

    @PostMapping
    public ResponseEntity<ChoiceSortAdminResponse> create(@PathVariable String kind,
                                                          @Valid @RequestBody SaveChoiceSortSetRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(kind, req));
    }

    @PutMapping("/{id}")
    public ChoiceSortAdminResponse update(@PathVariable String kind, @PathVariable String id,
                                          @Valid @RequestBody SaveChoiceSortSetRequest req) {
        return service.update(kind, id, req);
    }

    @PutMapping("/{id}/position")
    public List<ChoiceSortAdminResponse> move(@PathVariable String kind, @PathVariable String id,
                                              @Valid @RequestBody MoveChoiceSortSetRequest req) {
        return service.move(kind, id, req.position());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable String kind, @PathVariable String id) {
        service.delete(kind, id);
        return ResponseEntity.noContent().build();
    }
}
