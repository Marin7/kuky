package com.kuky.backend.units.controller;

import com.kuky.backend.units.dto.CreateUnitRequest;
import com.kuky.backend.units.dto.MoveUnitRequest;
import com.kuky.backend.units.dto.ReorderUnitsRequest;
import com.kuky.backend.units.dto.UnitAdminResponse;
import com.kuky.backend.units.dto.UpdateUnitRequest;
import com.kuky.backend.units.service.UnitService;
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
@RequestMapping("/api/v1/admin")
public class UnitAdminController {

    private final UnitService service;

    public UnitAdminController(UnitService service) {
        this.service = service;
    }

    @GetMapping("/courses/{courseId}/units")
    public List<UnitAdminResponse> list(@PathVariable String courseId) {
        return service.listForCourse(courseId);
    }

    @PostMapping("/courses/{courseId}/units")
    public ResponseEntity<UnitAdminResponse> create(@PathVariable String courseId,
                                                    @Valid @RequestBody CreateUnitRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(courseId, req));
    }

    @PutMapping("/courses/{courseId}/units/order")
    public List<UnitAdminResponse> reorder(@PathVariable String courseId,
                                           @Valid @RequestBody ReorderUnitsRequest req) {
        return service.reorder(courseId, req.orderedIds());
    }

    @PutMapping("/units/{id}")
    public UnitAdminResponse update(@PathVariable UUID id, @Valid @RequestBody UpdateUnitRequest req) {
        return service.update(id, req);
    }

    @PutMapping("/units/{id}/course")
    public UnitAdminResponse move(@PathVariable UUID id, @Valid @RequestBody MoveUnitRequest req) {
        return service.moveToCourse(id, req.courseId());
    }

    @DeleteMapping("/units/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
