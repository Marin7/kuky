package com.kuky.backend.games.controller;

import com.kuky.backend.games.dto.ChoiceSortListItem;
import com.kuky.backend.games.dto.ChoiceSortStartResponse;
import com.kuky.backend.games.dto.RevealRequest;
import com.kuky.backend.games.dto.RevealResponse;
import com.kuky.backend.games.dto.SortRequest;
import com.kuky.backend.games.dto.SortResponse;
import com.kuky.backend.games.service.ChoiceSortService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * The two-box sorting game for players (specs 093, 094): {@code kind} is {@code gender}
 * ("¿El o la?") or {@code ser-estar} ("¿Ser o estar?"). Open to everyone, signed out too (see SecurityConfig).
 */
@RestController
@RequestMapping("/api/v1/games/choice-sort/{kind}")
public class ChoiceSortController {

    private final ChoiceSortService service;

    public ChoiceSortController(ChoiceSortService service) {
        this.service = service;
    }

    @GetMapping("/sets")
    public List<ChoiceSortListItem> list(@PathVariable String kind) {
        return service.list(kind);
    }

    /** Path ids are strings so a malformed id is a 404 like an unknown one. */
    @GetMapping("/sets/{id}")
    public ChoiceSortStartResponse start(@PathVariable String kind, @PathVariable String id) {
        return service.start(kind, id);
    }

    @PostMapping("/sets/{id}/sort")
    public SortResponse sort(@PathVariable String kind, @PathVariable String id,
                             @Valid @RequestBody SortRequest req) {
        return service.sort(kind, id, req);
    }

    @PostMapping("/sets/{id}/reveal")
    public RevealResponse reveal(@PathVariable String kind, @PathVariable String id,
                                 @Valid @RequestBody RevealRequest req) {
        return service.reveal(kind, id, req);
    }
}
