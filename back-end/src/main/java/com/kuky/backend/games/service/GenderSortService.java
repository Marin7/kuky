package com.kuky.backend.games.service;

import com.kuky.backend.games.dto.GenderSortListItem;
import com.kuky.backend.games.dto.GenderSortStartResponse;
import com.kuky.backend.games.dto.GenderSortWordCardDto;
import com.kuky.backend.games.dto.RevealRequest;
import com.kuky.backend.games.dto.RevealResponse;
import com.kuky.backend.games.dto.RevealedWordDto;
import com.kuky.backend.games.dto.SortRequest;
import com.kuky.backend.games.dto.SortResponse;
import com.kuky.backend.games.exception.GenderSortSetChangedException;
import com.kuky.backend.games.exception.GenderSortSetNotFoundException;
import com.kuky.backend.games.model.GenderSortSet;
import com.kuky.backend.games.repository.GenderSortSetRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/**
 * What players do with "¿El o la?" (spec 093; any signed-in account). Read-only: rounds are never
 * stored. Each sort is judged on its own ({@link GenderSortRules#judge}); a word's article leaves
 * the server only when that word is sorted, or for every word when the round ends ({@link #reveal}).
 */
@Service
@Transactional(readOnly = true)
public class GenderSortService {

    private final GenderSortSetRepository repository;

    public GenderSortService(GenderSortSetRepository repository) {
        this.repository = repository;
    }

    public List<GenderSortListItem> list() {
        return repository.findAllOrdered().stream()
                .map(s -> new GenderSortListItem(s.id(), s.displayOrder() + 1, s.topic(), s.words().size()))
                .toList();
    }

    public GenderSortStartResponse start(String id) {
        GenderSortSet s = load(id);
        List<GenderSortWordCardDto> cards = s.words().stream()
                .map(w -> new GenderSortWordCardDto(w.id(), w.word(), w.hint()))
                .toList();
        return new GenderSortStartResponse(s.id(), s.displayOrder() + 1, repository.count(), s.topic(), cards,
                s.version());
    }

    public SortResponse sort(String id, SortRequest req) {
        GenderSortSet s = current(id, req.version());
        GenderSortRules.Judgement j = GenderSortRules.judge(s, req.wordId(), req.article());
        return new SortResponse(j.correct(), j.article(), j.note());
    }

    public RevealResponse reveal(String id, RevealRequest req) {
        GenderSortSet s = current(id, req.version());
        return new RevealResponse(s.words().stream()
                .map(w -> new RevealedWordDto(w.id(), w.article(), w.note()))
                .toList());
    }

    private GenderSortSet current(String id, String version) {
        GenderSortSet s = load(id);
        if (!s.version().equals(version)) {
            throw new GenderSortSetChangedException();
        }
        return s;
    }

    private GenderSortSet load(String id) {
        UUID uuid;
        try {
            uuid = UUID.fromString(id);
        } catch (IllegalArgumentException e) {
            throw new GenderSortSetNotFoundException();
        }
        return repository.findById(uuid).orElseThrow(GenderSortSetNotFoundException::new);
    }
}
