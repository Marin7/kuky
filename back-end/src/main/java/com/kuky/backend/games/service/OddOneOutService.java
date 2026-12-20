package com.kuky.backend.games.service;

import com.kuky.backend.games.dto.OddOneOutGroupCardDto;
import com.kuky.backend.games.dto.OddOneOutItemDto;
import com.kuky.backend.games.dto.OddOneOutListItem;
import com.kuky.backend.games.dto.OddOneOutStartResponse;
import com.kuky.backend.games.dto.PickRequest;
import com.kuky.backend.games.dto.PickResponse;
import com.kuky.backend.games.exception.OddOneOutSetChangedException;
import com.kuky.backend.games.exception.OddOneOutSetNotFoundException;
import com.kuky.backend.games.model.OddOneOutSet;
import com.kuky.backend.games.repository.OddOneOutSetRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.UUID;

/**
 * What players do with the game "El intruso" (spec 095; open to everyone, signed out too). Read-only: rounds
 * are never stored. Each pick is judged on its own ({@link OddOneOutRules#judge}); an intruder
 * leaves the server only through {@link #pick} — there is no reveal.
 */
@Service
@Transactional(readOnly = true)
public class OddOneOutService {

    private final OddOneOutSetRepository repository;

    public OddOneOutService(OddOneOutSetRepository repository) {
        this.repository = repository;
    }

    public List<OddOneOutListItem> list() {
        return repository.findAllOrdered().stream()
                .map(s -> new OddOneOutListItem(s.id(), s.displayOrder() + 1, s.topic(), s.groups().size()))
                .toList();
    }

    public OddOneOutStartResponse start(String id) {
        OddOneOutSet s = load(id);
        List<OddOneOutGroupCardDto> groups = s.groups().stream()
                .map(g -> new OddOneOutGroupCardDto(g.id(), g.items().stream().map(OddOneOutItemDto::of).toList()))
                .toList();
        return new OddOneOutStartResponse(s.id(), s.displayOrder() + 1, repository.count(), s.topic(), groups,
                s.version());
    }

    public PickResponse pick(String id, PickRequest req) {
        OddOneOutSet s = load(id);
        if (!s.version().equals(req.version())) {
            throw new OddOneOutSetChangedException();
        }
        OddOneOutRules.Judgement j = OddOneOutRules.judge(s, req.groupId(), req.itemId());
        return new PickResponse(j.correct(), j.intruderId(), j.explanation());
    }

    /** A malformed id looks like an unknown one. */
    static UUID parseId(String id) {
        try {
            return UUID.fromString(id);
        } catch (IllegalArgumentException e) {
            throw new OddOneOutSetNotFoundException();
        }
    }

    private OddOneOutSet load(String id) {
        return repository.findById(parseId(id)).orElseThrow(OddOneOutSetNotFoundException::new);
    }
}
