package com.kuky.backend.games.service;

import com.kuky.backend.games.dto.ChoiceSortCardDto;
import com.kuky.backend.games.dto.ChoiceSortListItem;
import com.kuky.backend.games.dto.ChoiceSortStartResponse;
import com.kuky.backend.games.dto.RevealRequest;
import com.kuky.backend.games.dto.RevealResponse;
import com.kuky.backend.games.dto.RevealedItemDto;
import com.kuky.backend.games.dto.SortRequest;
import com.kuky.backend.games.dto.SortResponse;
import com.kuky.backend.games.exception.ChoiceSortSetChangedException;
import com.kuky.backend.games.exception.ChoiceSortSetNotFoundException;
import com.kuky.backend.games.model.ChoiceSortSet;
import com.kuky.backend.games.model.SortKind;
import com.kuky.backend.games.repository.ChoiceSortSetRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/**
 * What players do with the two-box sorting game (specs 093, 094; open to everyone, signed out too). Read-only:
 * rounds are never stored. Each sort is judged on its own ({@link ChoiceSortRules#judge}); an item's
 * choice leaves the server only when that item is sorted, or for every item when the round ends
 * ({@link #reveal}). A set is only reachable under its own kind.
 */
@Service
@Transactional(readOnly = true)
public class ChoiceSortService {

    private final ChoiceSortSetRepository repository;

    public ChoiceSortService(ChoiceSortSetRepository repository) {
        this.repository = repository;
    }

    public List<ChoiceSortListItem> list(String kindSlug) {
        return repository.findAllOrdered(kind(kindSlug)).stream()
                .map(s -> new ChoiceSortListItem(s.id(), s.displayOrder() + 1, s.topic(), s.items().size()))
                .toList();
    }

    public ChoiceSortStartResponse start(String kindSlug, String id) {
        ChoiceSortSet s = load(kindSlug, id);
        List<ChoiceSortCardDto> cards = s.items().stream()
                .map(i -> new ChoiceSortCardDto(i.id(), i.text(), i.hint(), i.serForm(), i.estarForm()))
                .toList();
        return new ChoiceSortStartResponse(s.id(), s.kind(), s.displayOrder() + 1, repository.count(s.kind()),
                s.topic(), cards, s.version());
    }

    public SortResponse sort(String kindSlug, String id, SortRequest req) {
        ChoiceSortSet s = current(kindSlug, id, req.version());
        ChoiceSortRules.Judgement j = ChoiceSortRules.judge(s, req.itemId(), req.choice());
        return new SortResponse(j.correct(), j.choice(), j.note(), j.form());
    }

    public RevealResponse reveal(String kindSlug, String id, RevealRequest req) {
        ChoiceSortSet s = current(kindSlug, id, req.version());
        return new RevealResponse(s.items().stream()
                .map(i -> new RevealedItemDto(i.id(), i.choice(), i.note(), i.form()))
                .toList());
    }

    private ChoiceSortSet current(String kindSlug, String id, String version) {
        ChoiceSortSet s = load(kindSlug, id);
        if (!s.version().equals(version)) {
            throw new ChoiceSortSetChangedException();
        }
        return s;
    }

    /** An unknown kind looks like a missing set. */
    static SortKind kind(String slug) {
        return SortKind.fromSlug(slug).orElseThrow(ChoiceSortSetNotFoundException::new);
    }

    /** A malformed id looks like an unknown one. */
    static UUID parseId(String id) {
        try {
            return UUID.fromString(id);
        } catch (IllegalArgumentException e) {
            throw new ChoiceSortSetNotFoundException();
        }
    }

    private ChoiceSortSet load(String kindSlug, String id) {
        return repository.findById(kind(kindSlug), parseId(id)).orElseThrow(ChoiceSortSetNotFoundException::new);
    }
}
