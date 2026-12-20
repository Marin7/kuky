package com.kuky.backend.games.controller;

import com.kuky.backend.games.dto.GuessWordListItem;
import com.kuky.backend.games.dto.GuessWordStartResponse;
import com.kuky.backend.games.dto.PlayRequest;
import com.kuky.backend.games.dto.RoundStateResponse;
import com.kuky.backend.games.service.GuessWordService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** "Adivina la palabra" for players: open to everyone, signed out too (see SecurityConfig). */
@RestController
@RequestMapping("/api/v1/games/guess-word")
public class GuessWordController {

    private final GuessWordService service;

    public GuessWordController(GuessWordService service) {
        this.service = service;
    }

    @GetMapping("/words")
    public List<GuessWordListItem> list() {
        return service.list();
    }

    /** Path ids are strings so a malformed id is a 404 like an unknown one. */
    @GetMapping("/words/{id}")
    public GuessWordStartResponse start(@PathVariable String id) {
        return service.start(id);
    }

    @PostMapping("/words/{id}/play")
    public RoundStateResponse play(@PathVariable String id, @Valid @RequestBody PlayRequest req) {
        return service.play(id, req);
    }
}
