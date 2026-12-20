package com.kuky.backend.games.controller;

import com.kuky.backend.games.dto.OddOneOutListItem;
import com.kuky.backend.games.dto.OddOneOutStartResponse;
import com.kuky.backend.games.dto.PickRequest;
import com.kuky.backend.games.dto.PickResponse;
import com.kuky.backend.games.service.OddOneOutService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

/** The game "El intruso" for players (spec 095). Open to everyone, signed out too (see SecurityConfig). */
@RestController
@RequestMapping("/api/v1/games/odd-one-out")
public class OddOneOutController {

    private final OddOneOutService service;

    public OddOneOutController(OddOneOutService service) {
        this.service = service;
    }

    @GetMapping("/sets")
    public List<OddOneOutListItem> list() {
        return service.list();
    }

    /** Path ids are strings so a malformed id is a 404 like an unknown one. */
    @GetMapping("/sets/{id}")
    public OddOneOutStartResponse start(@PathVariable String id) {
        return service.start(id);
    }

    @PostMapping("/sets/{id}/pick")
    public PickResponse pick(@PathVariable String id, @Valid @RequestBody PickRequest req) {
        return service.pick(id, req);
    }
}
