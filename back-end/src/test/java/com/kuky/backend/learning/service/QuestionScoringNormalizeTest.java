package com.kuky.backend.learning.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.learning.dto.SubmitExerciseRequest;
import com.kuky.backend.learning.model.HomeworkQuestion;
import com.kuky.backend.learning.model.QuestionKind;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class QuestionScoringNormalizeTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void collapsesInnerWhitespaceRuns() {
        assertThat(QuestionScoring.normalize("menos  peligroso")).isEqualTo("menos peligroso");
        assertThat(QuestionScoring.normalize("  Menos \t peligroso ")).isEqualTo("menos peligroso");
    }

    @Test
    void treatsNonBreakingSpacesAsSpaces() {
        assertThat(QuestionScoring.normalize("menos peligroso")).isEqualTo("menos peligroso");
        assertThat(QuestionScoring.normalize(" menos peligroso ")).isEqualTo("menos peligroso");
    }

    @Test
    void dropsZeroWidthCharacters() {
        assertThat(QuestionScoring.normalize("me​nos peligroso﻿")).isEqualTo("menos peligroso");
    }

    @Test
    void composesDecomposedAccentsButAccentsStillCount() {
        assertThat(QuestionScoring.normalize("esquí")).isEqualTo("esquí");
        assertThat(QuestionScoring.normalize("esqui")).isNotEqualTo(QuestionScoring.normalize("esquí"));
    }

    @Test
    void multiBlankAcceptsDoubleSpacedAnswer() throws Exception {
        HomeworkQuestion q = new HomeworkQuestion();
        q.setId(UUID.randomUUID());
        q.setKind(QuestionKind.MULTI_BLANK);
        q.setPrompt("¿Qué deporte es (-peligroso) ___, el esquí o el alpinismo?");
        q.setStructureJson("{\"blanks\":[{\"acceptedAnswers\":[\"menos peligroso\"]}]}");

        SubmitExerciseRequest.AnswerDto given = new SubmitExerciseRequest.AnswerDto(
                q.getId(), List.of(),
                objectMapper.readTree("{\"blanks\":[\"menos  peligroso\"]}"),
                null, null);

        assertThat(new QuestionScoring(objectMapper).grade(q, given).score()).isEqualTo(1.0);
    }
}
