package com.kuky.backend.games.controller;

import com.kuky.backend.games.dto.GenderSortListItem;
import com.kuky.backend.games.dto.GenderSortStartResponse;
import com.kuky.backend.games.dto.RevealRequest;
import com.kuky.backend.games.dto.RevealResponse;
import com.kuky.backend.games.dto.SortRequest;
import com.kuky.backend.games.dto.SortResponse;
import com.kuky.backend.games.service.GenderSortService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** "¿El o la?" for players (spec 093): any signed-in account (see SecurityConfig). */
@RestController
@RequestMapping("/api/v1/games/gender-sort")
public class GenderSortController {

    private final GenderSortService service;

    public GenderSortController(GenderSortService service) {
        this.service = service;
    }

    @GetMapping("/sets")
    public List<GenderSortListItem> list() {
        return service.list();
    }

    /** Path ids are strings so a malformed id is a 404 like an unknown one. */
    @GetMapping("/sets/{id}")
    public GenderSortStartResponse start(@PathVariable String id) {
        return service.start(id);
    }

    @PostMapping("/sets/{id}/sort")
    public SortResponse sort(@PathVariable String id, @Valid @RequestBody SortRequest req) {
        return service.sort(id, req);
    }

    @PostMapping("/sets/{id}/reveal")
    public RevealResponse reveal(@PathVariable String id, @Valid @RequestBody RevealRequest req) {
        return service.reveal(id, req);
    }
}
