package com.kuky.backend.games.service;

import com.kuky.backend.games.dto.ChoiceSortAdminResponse;
import com.kuky.backend.games.dto.ChoiceSortItemDto;
import com.kuky.backend.games.dto.SaveChoiceSortSetRequest;
import com.kuky.backend.games.exception.ChoiceSortSetNotFoundException;
import com.kuky.backend.games.model.ChoiceSortItem;
import com.kuky.backend.games.model.ChoiceSortSet;
import com.kuky.backend.games.model.SortKind;
import com.kuky.backend.games.repository.ChoiceSortSetRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * The teacher's management of the two-box sorting sets (specs 093, 094). Positions stay contiguous
 * (0..n-1) within each kind: every change to the order first takes that kind's order lock. There is
 * no limit on the number of sets, so reordering is "move to position" instead of sending the whole
 * list. A set's kind comes from the path and can never change.
 */
@Service
@Transactional
public class ChoiceSortAdminService {

    private final ChoiceSortSetRepository repository;

    public ChoiceSortAdminService(ChoiceSortSetRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<ChoiceSortAdminResponse> list(String kindSlug) {
        return all(ChoiceSortService.kind(kindSlug));
    }

    @Transactional(readOnly = true)
    public ChoiceSortAdminResponse get(String kindSlug, String id) {
        return ChoiceSortAdminResponse.of(load(ChoiceSortService.kind(kindSlug), ChoiceSortService.parseId(id)));
    }

    public ChoiceSortAdminResponse create(String kindSlug, SaveChoiceSortSetRequest req) {
        SortKind kind = ChoiceSortService.kind(kindSlug);
        String topic = ChoiceSortRules.normalizeTopic(req.topic());
        List<ChoiceSortItem> items = normalize(kind, req.items());
        repository.lockOrder(kind);
        return ChoiceSortAdminResponse.of(repository.insert(kind, topic, items, repository.count(kind)));
    }

    public ChoiceSortAdminResponse update(String kindSlug, String id, SaveChoiceSortSetRequest req) {
        SortKind kind = ChoiceSortService.kind(kindSlug);
        UUID uuid = ChoiceSortService.parseId(id);
        load(kind, uuid);
        String topic = ChoiceSortRules.normalizeTopic(req.topic());
        List<ChoiceSortItem> items = normalize(kind, req.items());
        return ChoiceSortAdminResponse.of(repository.update(kind, uuid, topic, items));
    }

    /** Moves a set to the 1-based {@code position} within its kind, clamped; returns the kind's list. */
    public List<ChoiceSortAdminResponse> move(String kindSlug, String id, int position) {
        SortKind kind = ChoiceSortService.kind(kindSlug);
        UUID uuid = ChoiceSortService.parseId(id);
        repository.lockOrder(kind);
        ChoiceSortSet s = load(kind, uuid);
        int n = repository.count(kind);
        int from = s.displayOrder();
        int to = Math.max(1, Math.min(position, n)) - 1;
        if (to < from) {
            repository.shiftRange(kind, to, from - 1, 1);
            repository.setOrder(kind, uuid, to);
        } else if (to > from) {
            repository.shiftRange(kind, from + 1, to, -1);
            repository.setOrder(kind, uuid, to);
        }
        return all(kind);
    }

    public void delete(String kindSlug, String id) {
        SortKind kind = ChoiceSortService.kind(kindSlug);
        UUID uuid = ChoiceSortService.parseId(id);
        repository.lockOrder(kind);
        ChoiceSortSet s = load(kind, uuid);
        repository.delete(kind, uuid);
        repository.compactAfter(kind, s.displayOrder());
    }

    private List<ChoiceSortAdminResponse> all(SortKind kind) {
        return repository.findAllOrdered(kind).stream().map(ChoiceSortAdminResponse::of).toList();
    }

    private static List<ChoiceSortItem> normalize(SortKind kind, List<ChoiceSortItemDto> rows) {
        if (rows == null) {
            return ChoiceSortRules.normalizeItems(kind, null);
        }
        List<ChoiceSortRules.ItemInput> in = new ArrayList<>(rows.size());
        for (ChoiceSortItemDto r : rows) {
            in.add(r == null ? null
                    : new ChoiceSortRules.ItemInput(r.id(), r.text(), r.choice(), r.hint(), r.note(), r.serForm(),
                    r.estarForm()));
        }
        return ChoiceSortRules.normalizeItems(kind, in);
    }

    private ChoiceSortSet load(SortKind kind, UUID id) {
        return repository.findById(kind, id).orElseThrow(ChoiceSortSetNotFoundException::new);
    }
}
