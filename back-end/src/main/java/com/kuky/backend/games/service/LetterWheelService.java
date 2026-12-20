package com.kuky.backend.games.service;

import com.kuky.backend.games.dto.LetterWheelListItem;
import com.kuky.backend.games.dto.LetterWheelStartResponse;
import com.kuky.backend.games.dto.WheelAnswerDto;
import com.kuky.backend.games.dto.WheelClueDto;
import com.kuky.backend.games.dto.WheelLetterStateDto;
import com.kuky.backend.games.dto.WheelPlayRequest;
import com.kuky.backend.games.dto.WheelStateResponse;
import com.kuky.backend.games.exception.LetterWheelChangedException;
import com.kuky.backend.games.exception.LetterWheelNotFoundException;
import com.kuky.backend.games.model.LetterWheel;
import com.kuky.backend.games.repository.LetterWheelRepository;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * What players do with "La rueda de letras" (open to everyone, signed out too). Read-only: games are never
 * stored; {@link #play} judges the game's whole answer history with {@link LetterWheelRules}.
 */
@Service
public class LetterWheelService {

    private final LetterWheelRepository repository;

    public LetterWheelService(LetterWheelRepository repository) {
        this.repository = repository;
    }

    public List<LetterWheelListItem> list() {
        return repository.findAllOrdered().stream()
                .map(w -> new LetterWheelListItem(w.id(), w.displayOrder() + 1, w.topic(), w.letters().size()))
                .toList();
    }

    public LetterWheelStartResponse start(String id) {
        LetterWheel w = load(id);
        List<WheelClueDto> clues = w.letters().stream()
                .map(l -> new WheelClueDto(String.valueOf(l.letter()), l.mode().name(), l.clue()))
                .toList();
        return new LetterWheelStartResponse(w.id(), w.displayOrder() + 1, repository.count(), w.topic(),
                clues, w.version());
    }

    public WheelStateResponse play(String id, WheelPlayRequest req) {
        LetterWheel w = load(id);
        if (!w.version().equals(req.version())) {
            throw new LetterWheelChangedException();
        }
        List<LetterWheelRules.Answer> answers = new ArrayList<>(req.answers().size());
        for (WheelAnswerDto a : req.answers()) {
            answers.add(a == null ? null : new LetterWheelRules.Answer(a.letter(), a.answer()));
        }
        LetterWheelRules.Judgement j = LetterWheelRules.judge(w.letters(), answers, req.end());
        List<WheelLetterStateDto> letters = j.letters().stream()
                .map(r -> new WheelLetterStateDto(String.valueOf(r.letter()), r.state().name(), r.word(), r.given(),
                        r.alternatives().isEmpty() ? null : r.alternatives(),
                        r.close() == null ? null : r.close().name(), r.closeTo()))
                .toList();
        return new WheelStateResponse(j.finished() ? "FINISHED" : "PLAYING", letters, j.right(), j.wrong(),
                j.pending());
    }

    private LetterWheel load(String id) {
        UUID uuid;
        try {
            uuid = UUID.fromString(id);
        } catch (IllegalArgumentException e) {
            throw new LetterWheelNotFoundException();
        }
        return repository.findById(uuid).orElseThrow(LetterWheelNotFoundException::new);
    }
}
