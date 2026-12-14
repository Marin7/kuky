package com.kuky.backend.games.service;

import com.kuky.backend.games.dto.GuessWordAdminResponse;
import com.kuky.backend.games.dto.SaveGuessWordRequest;
import com.kuky.backend.games.exception.DuplicateGuessWordException;
import com.kuky.backend.games.exception.GuessWordNotFoundException;
import com.kuky.backend.games.model.GuessWord;
import com.kuky.backend.games.repository.GuessWordRepository;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/**
 * The teacher's management of "Adivina la palabra" words. Positions stay contiguous (0..n-1):
 * every change to the order first takes the order lock. There is no limit on the number of words,
 * so reordering is "move to position" instead of sending the whole list.
 */
@Service
@Transactional
public class GuessWordAdminService {

    private final GuessWordRepository repository;

    public GuessWordAdminService(GuessWordRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<GuessWordAdminResponse> list() {
        return repository.findAllOrdered().stream().map(GuessWordAdminResponse::of).toList();
    }

    public GuessWordAdminResponse create(SaveGuessWordRequest req) {
        String word = GuessWordRules.normalizeWord(req.word());
        String description = GuessWordRules.normalizeDescription(req.description());
        repository.lockOrder();
        try {
            return GuessWordAdminResponse.of(repository.insert(word, description, repository.count()));
        } catch (DuplicateKeyException e) {
            throw new DuplicateGuessWordException();
        }
    }

    public GuessWordAdminResponse update(UUID id, SaveGuessWordRequest req) {
        String word = GuessWordRules.normalizeWord(req.word());
        String description = GuessWordRules.normalizeDescription(req.description());
        load(id);
        try {
            return GuessWordAdminResponse.of(repository.update(id, word, description));
        } catch (DuplicateKeyException e) {
            throw new DuplicateGuessWordException();
        }
    }

    /** Moves a word to the 1-based {@code position}, clamped to the list; returns the whole list. */
    public List<GuessWordAdminResponse> move(UUID id, int position) {
        repository.lockOrder();
        GuessWord w = load(id);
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
        GuessWord w = load(id);
        repository.delete(id);
        repository.compactAfter(w.displayOrder());
    }

    private GuessWord load(UUID id) {
        return repository.findById(id).orElseThrow(GuessWordNotFoundException::new);
    }
}
