package com.kuky.backend.games.service;

import com.kuky.backend.games.dto.GenderSortAdminResponse;
import com.kuky.backend.games.dto.GenderSortWordDto;
import com.kuky.backend.games.dto.SaveGenderSortSetRequest;
import com.kuky.backend.games.exception.GenderSortSetNotFoundException;
import com.kuky.backend.games.model.GenderSortSet;
import com.kuky.backend.games.model.GenderSortWord;
import com.kuky.backend.games.repository.GenderSortSetRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * The teacher's management of "¿El o la?" word sets (spec 093). Positions stay contiguous
 * (0..n-1): every change to the order first takes the order lock. There is no limit on the number
 * of sets, so reordering is "move to position" instead of sending the whole list.
 */
@Service
@Transactional
public class GenderSortAdminService {

    private final GenderSortSetRepository repository;

    public GenderSortAdminService(GenderSortSetRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<GenderSortAdminResponse> list() {
        return repository.findAllOrdered().stream().map(GenderSortAdminResponse::of).toList();
    }

    @Transactional(readOnly = true)
    public GenderSortAdminResponse get(UUID id) {
        return GenderSortAdminResponse.of(load(id));
    }

    public GenderSortAdminResponse create(SaveGenderSortSetRequest req) {
        String topic = GenderSortRules.normalizeTopic(req.topic());
        List<GenderSortWord> words = normalize(req.words());
        repository.lockOrder();
        return GenderSortAdminResponse.of(repository.insert(topic, words, repository.count()));
    }

    public GenderSortAdminResponse update(UUID id, SaveGenderSortSetRequest req) {
        String topic = GenderSortRules.normalizeTopic(req.topic());
        List<GenderSortWord> words = normalize(req.words());
        load(id);
        return GenderSortAdminResponse.of(repository.update(id, topic, words));
    }

    /** Moves a set to the 1-based {@code position}, clamped to the list; returns the whole list. */
    public List<GenderSortAdminResponse> move(UUID id, int position) {
        repository.lockOrder();
        GenderSortSet s = load(id);
        int n = repository.count();
        int from = s.displayOrder();
        int to = Math.max(1, Math.min(position, n)) - 1;
        if (to < from) {
            repository.shiftRange(to, from - 1, 1);
            repository.setOrder(id, to);
        } else if (to > from) {
            repository.shiftRange(from + 1, to, -1);
            repository.setOrder(id, to);
        }
        return list();
    }

    public void delete(UUID id) {
        repository.lockOrder();
        GenderSortSet s = load(id);
        repository.delete(id);
        repository.compactAfter(s.displayOrder());
    }

    private static List<GenderSortWord> normalize(List<GenderSortWordDto> rows) {
        if (rows == null) {
            return GenderSortRules.normalizeWords(null);
        }
        List<GenderSortRules.WordInput> in = new ArrayList<>(rows.size());
        for (GenderSortWordDto r : rows) {
            in.add(r == null ? null
                    : new GenderSortRules.WordInput(r.id(), r.word(), r.article(), r.hint(), r.note()));
        }
        return GenderSortRules.normalizeWords(in);
    }

    private GenderSortSet load(UUID id) {
        return repository.findById(id).orElseThrow(GenderSortSetNotFoundException::new);
    }
}
