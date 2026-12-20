package com.kuky.backend.games.controller;

import com.kuky.backend.games.dto.LetterWheelListItem;
import com.kuky.backend.games.dto.LetterWheelStartResponse;
import com.kuky.backend.games.dto.WheelPlayRequest;
import com.kuky.backend.games.dto.WheelStateResponse;
import com.kuky.backend.games.service.LetterWheelService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** "La rueda de letras" for players: open to everyone, signed out too (see SecurityConfig). */
@RestController
@RequestMapping("/api/v1/games/letter-wheel")
public class LetterWheelController {

    private final LetterWheelService service;

    public LetterWheelController(LetterWheelService service) {
        this.service = service;
    }

    @GetMapping("/wheels")
    public List<LetterWheelListItem> list() {
        return service.list();
    }

    /** Path ids are strings so a malformed id is a 404 like an unknown one. */
    @GetMapping("/wheels/{id}")
    public LetterWheelStartResponse start(@PathVariable String id) {
        return service.start(id);
    }

    @PostMapping("/wheels/{id}/play")
    public WheelStateResponse play(@PathVariable String id, @Valid @RequestBody WheelPlayRequest req) {
        return service.play(id, req);
    }
}
