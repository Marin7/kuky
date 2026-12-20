package com.kuky.backend.games.service;

import com.kuky.backend.games.dto.GuessWordListItem;
import com.kuky.backend.games.dto.GuessWordStartResponse;
import com.kuky.backend.games.dto.LastMoveDto;
import com.kuky.backend.games.dto.MoveDto;
import com.kuky.backend.games.dto.PlayRequest;
import com.kuky.backend.games.dto.RoundStateResponse;
import com.kuky.backend.games.dto.TileDto;
import com.kuky.backend.games.dto.TriedLetterDto;
import com.kuky.backend.games.exception.GuessWordChangedException;
import com.kuky.backend.games.exception.GuessWordNotFoundException;
import com.kuky.backend.games.model.GuessWord;
import com.kuky.backend.games.repository.GuessWordRepository;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * What players do with "Adivina la palabra" (open to everyone, signed out too). Read-only: rounds are never
 * stored; {@link #play} replays the round's whole move history with {@link GuessWordRules}.
 */
@Service
public class GuessWordService {

    private final GuessWordRepository repository;

    public GuessWordService(GuessWordRepository repository) {
        this.repository = repository;
    }

    public List<GuessWordListItem> list() {
        List<GuessWord> words = repository.findAllOrdered();
        List<GuessWordListItem> items = new ArrayList<>(words.size());
        for (GuessWord w : words) {
            items.add(new GuessWordListItem(w.id(), w.displayOrder() + 1, GuessWordRules.letterCount(w.word())));
        }
        return items;
    }

    public GuessWordStartResponse start(String id) {
        GuessWord w = load(id);
        List<TileDto> tiles = GuessWordRules.startTiles(w.word()).stream().map(TileDto::of).toList();
        return new GuessWordStartResponse(w.id(), w.displayOrder() + 1, repository.count(),
                w.description(), tiles, GuessWordRules.MAX_LIVES, w.version());
    }

    public RoundStateResponse play(String id, PlayRequest req) {
        GuessWord w = load(id);
        if (!w.version().equals(req.version())) {
            throw new GuessWordChangedException();
        }
        List<GuessWordRules.Move> moves = new ArrayList<>(req.moves().size());
        for (MoveDto m : req.moves()) {
            moves.add(m == null ? null : new GuessWordRules.Move(m.letter(), m.word()));
        }
        GuessWordRules.RoundState st = GuessWordRules.play(w.word(), moves);
        GuessWordRules.LastMove lm = st.lastMove();
        return new RoundStateResponse(
                st.status().name(),
                st.tiles().stream().map(TileDto::of).toList(),
                st.found(),
                st.word(),
                st.tried().stream().map(t -> new TriedLetterDto(String.valueOf(t.letter()), t.correct())).toList(),
                st.wrongWords(),
                st.livesLeft(),
                GuessWordRules.MAX_LIVES,
                lm == null ? null : new LastMoveDto(lm.type(),
                        lm.letter() == null ? null : String.valueOf(lm.letter()), lm.occurrences(), lm.correct()));
    }

    private GuessWord load(String id) {
        UUID uuid;
        try {
            uuid = UUID.fromString(id);
        } catch (IllegalArgumentException e) {
            throw new GuessWordNotFoundException();
        }
        return repository.findById(uuid).orElseThrow(GuessWordNotFoundException::new);
    }
}
