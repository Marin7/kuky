package com.kuky.backend.games.service;

import com.kuky.backend.games.dto.OddOneOutAdminResponse;
import com.kuky.backend.games.dto.OddOneOutGroupDto;
import com.kuky.backend.games.dto.OddOneOutItemInputDto;
import com.kuky.backend.games.dto.SaveOddOneOutSetRequest;
import com.kuky.backend.games.exception.OddOneOutSetNotFoundException;
import com.kuky.backend.games.model.OddOneOutGroup;
import com.kuky.backend.games.model.OddOneOutSet;
import com.kuky.backend.games.repository.OddOneOutSetRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * The teacher's management of the odd-one-out sets (spec 095). Positions stay contiguous (0..n-1):
 * every change to the order first takes the order lock. There is no limit on the number of sets, so
 * reordering is "move to position" instead of sending the whole list.
 */
@Service
@Transactional
public class OddOneOutAdminService {

    private final OddOneOutSetRepository repository;

    public OddOneOutAdminService(OddOneOutSetRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<OddOneOutAdminResponse> list() {
        return repository.findAllOrdered().stream().map(OddOneOutAdminResponse::of).toList();
    }

    @Transactional(readOnly = true)
    public OddOneOutAdminResponse get(String id) {
        return OddOneOutAdminResponse.of(load(OddOneOutService.parseId(id)));
    }

    public OddOneOutAdminResponse create(SaveOddOneOutSetRequest req) {
        String topic = OddOneOutRules.normalizeTopic(req.topic());
        List<OddOneOutGroup> groups = normalize(req.groups());
        repository.lockOrder();
        return OddOneOutAdminResponse.of(repository.insert(topic, groups, repository.count()));
    }

    public OddOneOutAdminResponse update(String id, SaveOddOneOutSetRequest req) {
        UUID uuid = OddOneOutService.parseId(id);
        load(uuid);
        String topic = OddOneOutRules.normalizeTopic(req.topic());
        List<OddOneOutGroup> groups = normalize(req.groups());
        return OddOneOutAdminResponse.of(repository.update(uuid, topic, groups));
    }

    /** Moves a set to the 1-based {@code position}, clamped; returns the whole list. */
    public List<OddOneOutAdminResponse> move(String id, int position) {
        UUID uuid = OddOneOutService.parseId(id);
        repository.lockOrder();
        OddOneOutSet s = load(uuid);
        int n = repository.count();
        int from = s.displayOrder();
        int to = Math.max(1, Math.min(position, n)) - 1;
        if (to < from) {
            repository.shiftRange(to, from - 1, 1);
            repository.setOrder(uuid, to);
        } else if (to > from) {
            repository.shiftRange(from + 1, to, -1);
            repository.setOrder(uuid, to);
        }
        return list();
    }

    public void delete(String id) {
        UUID uuid = OddOneOutService.parseId(id);
        repository.lockOrder();
        OddOneOutSet s = load(uuid);
        repository.delete(uuid);
        repository.compactAfter(s.displayOrder());
    }

    private static List<OddOneOutGroup> normalize(List<OddOneOutGroupDto> rows) {
        if (rows == null) {
            return OddOneOutRules.normalizeGroups(null);
        }
        List<OddOneOutRules.GroupInput> in = new ArrayList<>(rows.size());
        for (OddOneOutGroupDto r : rows) {
            in.add(r == null ? null
                    : new OddOneOutRules.GroupInput(r.id(), items(r.items()), r.intruderIndex(), r.explanation()));
        }
        return OddOneOutRules.normalizeGroups(in);
    }

    private static List<OddOneOutRules.ItemInput> items(List<OddOneOutItemInputDto> items) {
        if (items == null) return null;
        List<OddOneOutRules.ItemInput> in = new ArrayList<>(items.size());
        for (OddOneOutItemInputDto i : items) {
            in.add(i == null ? null : new OddOneOutRules.ItemInput(i.id(), i.text()));
        }
        return in;
    }

    private OddOneOutSet load(UUID id) {
        return repository.findById(id).orElseThrow(OddOneOutSetNotFoundException::new);
    }
}
