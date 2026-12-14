package com.kuky.backend.games.service;

import com.kuky.backend.games.dto.LetterWheelAdminResponse;
import com.kuky.backend.games.dto.SaveLetterWheelRequest;
import com.kuky.backend.games.dto.WheelLetterDto;
import com.kuky.backend.games.exception.LetterWheelNotFoundException;
import com.kuky.backend.games.model.LetterWheel;
import com.kuky.backend.games.model.WheelLetter;
import com.kuky.backend.games.repository.LetterWheelRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * The teacher's management of "La rueda de letras" wheels. Positions stay contiguous (0..n-1):
 * every change to the order first takes the order lock. There is no limit on the number of
 * wheels, so reordering is "move to position" instead of sending the whole list.
 */
@Service
@Transactional
public class LetterWheelAdminService {

    private final LetterWheelRepository repository;

    public LetterWheelAdminService(LetterWheelRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<LetterWheelAdminResponse> list() {
        return repository.findAllOrdered().stream().map(LetterWheelAdminResponse::of).toList();
    }

    @Transactional(readOnly = true)
    public LetterWheelAdminResponse get(UUID id) {
        return LetterWheelAdminResponse.of(load(id));
    }

    public LetterWheelAdminResponse create(SaveLetterWheelRequest req) {
        String topic = LetterWheelRules.normalizeTopic(req.topic());
        List<WheelLetter> letters = normalize(req.letters());
        repository.lockOrder();
        return LetterWheelAdminResponse.of(repository.insert(topic, letters, repository.count()));
    }

    public LetterWheelAdminResponse update(UUID id, SaveLetterWheelRequest req) {
        String topic = LetterWheelRules.normalizeTopic(req.topic());
        List<WheelLetter> letters = normalize(req.letters());
        load(id);
        return LetterWheelAdminResponse.of(repository.update(id, topic, letters));
    }

    /** Moves a wheel to the 1-based {@code position}, clamped to the list; returns the whole list. */
    public List<LetterWheelAdminResponse> move(UUID id, int position) {
        repository.lockOrder();
        LetterWheel w = load(id);
        int n = repository.count();
        int from = w.displayOrder();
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
        LetterWheel w = load(id);
        repository.delete(id);
        repository.compactAfter(w.displayOrder());
    }

    private static List<WheelLetter> normalize(List<WheelLetterDto> rows) {
        List<LetterWheelRules.LetterInput> in = new ArrayList<>(rows.size());
        for (WheelLetterDto r : rows) {
            in.add(r == null ? null : new LetterWheelRules.LetterInput(r.letter(), r.mode(), r.word(), r.clue(),
                    r.alternatives()));
        }
        return LetterWheelRules.normalizeLetters(in);
    }

    private LetterWheel load(UUID id) {
        return repository.findById(id).orElseThrow(LetterWheelNotFoundException::new);
    }
}
