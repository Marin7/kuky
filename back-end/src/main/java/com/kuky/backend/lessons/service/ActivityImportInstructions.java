package com.kuky.backend.lessons.service;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Spec 090: the instructions the teacher copies for Claude. Built once from
 * {@code activity-import/instructions.md} and the example documents, with every limit filled in from the
 * constants the importer and the content classes really enforce, so the text cannot drift from the rules.
 */
@Component
public class ActivityImportInstructions {

    /** Example files, in the order the kinds are listed (each must import as-is; see the integration test). */
    public static final List<String> EXAMPLES = List.of(
            "question", "fill-answer", "multi-blank", "drag-drop", "matching", "sort", "classify", "find-errors",
            "chat", "scene");

    private final String text;

    public ActivityImportInstructions() {
        this.text = build();
    }

    public String text() {
        return text;
    }

    /** The example document {@code name}.json as stored in the resources. */
    public static String example(String name) {
        return read("activity-import/examples/" + name + ".json");
    }

    static String build() {
        String template = read("activity-import/instructions.md");
        StringBuilder examples = new StringBuilder();
        for (String name : EXAMPLES) {
            examples.append("### ").append(name).append("\n\n```json\n")
                    .append(example(name).strip()).append("\n```\n\n");
        }
        Map<String, Object> values = new LinkedHashMap<>();
        values.put("FORMAT", ActivityImport.FORMAT);
        values.put("VERSION", ActivityImport.VERSION);
        values.put("MAX_ID_LENGTH", ActivityImport.MAX_ID_LENGTH);
        values.put("MAX_TEXT_LENGTH", ActivityImport.MAX_TEXT_LENGTH);
        values.put("BUTTON_LABEL", ButtonContent.MAX_LABEL_LENGTH);
        values.put("BUTTON_COLORS", String.join(", ", ButtonContent.COLORS));
        values.put("BUTTON_SIZES", String.join(", ", ButtonContent.SIZES));
        values.put("TEXT_LENGTH", PageBlockService.MAX_TEXT_LENGTH);
        values.put("INPUT_LABEL", TextInputContent.MAX_LABEL_LENGTH);
        values.put("PROMPT", ActivityContent.MAX_PROMPT_LENGTH);
        values.put("EXPLANATION", ActivityContent.MAX_EXPLANATION_LENGTH);
        values.put("QUESTION_MIN", ActivityContent.MIN_ANSWERS);
        values.put("QUESTION_MAX", ActivityContent.MAX_ANSWERS);
        values.put("FILL_MAX", FillAnswerContent.MAX_ANSWERS);
        values.put("ANSWER_LENGTH", FillAnswerContent.MAX_ANSWER_LENGTH);
        values.put("BLANKS_MAX", MultiBlankContent.MAX_BLANKS);
        values.put("BLANK_ANSWERS_MAX", MultiBlankContent.MAX_ACCEPTED_PER_BLANK);
        values.put("DRAG_ITEMS_MIN", LinkedDragDropContent.MIN_ITEMS);
        values.put("DRAG_ITEMS_MAX", LinkedDragDropContent.MAX_ITEMS);
        values.put("DRAG_TARGETS_MAX", LinkedDragDropContent.MAX_TARGETS);
        values.put("MATCHING_MIN", MatchingContent.MIN_LEFT);
        values.put("MATCHING_MAX", MatchingContent.MAX_ITEMS);
        values.put("SORT_MIN", SortContent.MIN_ITEMS);
        values.put("SORT_MAX", SortContent.MAX_ITEMS);
        values.put("CLASSIFY_CATEGORIES_MIN", ClassifyContent.MIN_CATEGORIES);
        values.put("CLASSIFY_CATEGORIES_MAX", ClassifyContent.MAX_CATEGORIES);
        values.put("CLASSIFY_ITEMS_MIN", ClassifyContent.MIN_ITEMS);
        values.put("CLASSIFY_ITEMS_MAX", ClassifyContent.MAX_ITEMS);
        values.put("FIND_MIN", FindErrorsContent.MIN_ITEMS);
        values.put("FIND_MAX", FindErrorsContent.MAX_ITEMS);
        values.put("CORRECTION_LENGTH", FindErrorsContent.MAX_CORRECTION_LENGTH);
        values.put("CHAT_CONTACT", ChatContent.MAX_CONTACT_LENGTH);
        values.put("SCENE_CHARACTERS", String.join(", ", SceneContent.CHARACTERS));
        values.put("CHAT_MESSAGES", ChatContent.MAX_MESSAGES);
        values.put("CHAT_MESSAGE_LENGTH", ChatContent.MAX_MESSAGE_LENGTH);
        values.put("CHAT_OPTIONS", ChatContent.OPTIONS);
        values.put("CHAT_OPTION_LENGTH", ChatContent.MAX_OPTION_LENGTH);
        values.put("CHAT_ANSWERS", ChatContent.MAX_ANSWERS);
        values.put("CHAT_ANSWER_LENGTH", ChatContent.MAX_ANSWER_LENGTH);
        values.put("PER_ROW", PageLayout.MAX_PER_ROW);
        values.put("PAGE_BLOCKS", PageBlockService.MAX_BLOCKS);
        values.put("KINDS", String.join(", ", ActivityImport.KINDS.keySet()));
        values.put("EXAMPLES", examples.toString().strip());
        String out = template;
        for (Map.Entry<String, Object> e : values.entrySet()) {
            out = out.replace("{{" + e.getKey() + "}}", String.valueOf(e.getValue()));
        }
        if (out.contains("{{")) {
            throw new IllegalStateException("Unknown placeholder left in activity-import/instructions.md");
        }
        return out;
    }

    private static String read(String path) {
        try (InputStream in = new ClassPathResource(path).getInputStream()) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new UncheckedIOException("Missing resource " + path, e);
        }
    }
}
