package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.kuky.backend.lessons.dto.CheckAnswerResponse;
import com.kuky.backend.lessons.dto.PageBlockAdminResponse;
import com.kuky.backend.lessons.dto.RevealAnswerResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.kuky.backend.lessons.exception.ActivityFullException;
import com.kuky.backend.lessons.exception.GroupFullException;
import com.kuky.backend.lessons.exception.LessonImageNotFoundException;
import com.kuky.backend.lessons.exception.LessonPageNotFoundException;
import com.kuky.backend.lessons.exception.PageBlockLimitException;
import com.kuky.backend.lessons.exception.PageBlockNotFoundException;
import com.kuky.backend.lessons.model.LessonKind;
import com.kuky.backend.lessons.model.PageBlock;
import com.kuky.backend.lessons.repository.LessonRepository;
import com.kuky.backend.lessons.repository.LessonImageRepository;
import com.kuky.backend.lessons.repository.LessonPageRepository;
import com.kuky.backend.lessons.repository.PageBlockRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Content blocks of a lesson page. Every mutation runs in one transaction that first locks the
 * page row, so the 100-block limit and the contiguous positions hold under concurrent requests.
 * Content is always normalized ({@link RichTextDocument}) before it is stored.
 */
@Service
@Transactional
public class PageBlockService {

    static final int MAX_BLOCKS = 100;
    static final String TYPE_TEXT = "TEXT";
    static final int MAX_TEXT_LENGTH = 10_000;
    static final String TYPE_IMAGE = "IMAGE";
    static final int MAX_IMAGE_TEXT_LENGTH = 200;
    static final String TYPE_BUTTON = "BUTTON";
    static final String TYPE_TEXT_INPUT = "TEXT_INPUT";
    static final String TYPE_ACTIVITY = "ACTIVITY";
    static final String TYPE_FILL_ANSWER = "FILL_ANSWER";
    static final String TYPE_TRUE_FALSE = "TRUE_FALSE";
    static final String TYPE_DRAG_DROP = "DRAG_DROP";
    static final String TYPE_GROUP = "GROUP";
    static final int MAX_GROUP_CHILDREN = PageLayout.MAX_GROUP_CHILDREN;
    private static final ObjectMapper MAPPER = new ObjectMapper();

    private final PageBlockRepository blocks;
    private final LessonPageRepository pages;
    private final LessonImageRepository images;
    private final LessonRepository lessons;

    public PageBlockService(PageBlockRepository blocks, LessonPageRepository pages,
                            LessonImageRepository images, LessonRepository lessons) {
        this.blocks = blocks;
        this.pages = pages;
        this.images = images;
        this.lessons = lessons;
    }

    @Transactional(readOnly = true)
    public List<PageBlockAdminResponse> listAdmin(UUID pageId) {
        pages.findById(pageId).orElseThrow(LessonPageNotFoundException::new);
        return topLevelAdmin(pageId);
    }

    /**
     * Public, read-only: is {@code buttonId} the correct answer of an activity? A wrong answer
     * reveals nothing else; the explanation is returned only with a correct one. An activity that
     * visitors cannot see yet (fewer than 2 answers, or none marked correct) is "not found".
     */
    @Transactional(readOnly = true)
    public CheckAnswerResponse check(UUID activityId, UUID buttonId, String answer, Boolean choice,
                                      List<String> placements) {
        PageBlock activity = blocks.findById(activityId).orElseThrow(PageBlockNotFoundException::new);
        if (TYPE_FILL_ANSWER.equals(activity.type())) {
            return checkTyped(activity, answer);
        }
        if (TYPE_TRUE_FALSE.equals(activity.type())) {
            return checkChoice(activity, choice);
        }
        if (TYPE_DRAG_DROP.equals(activity.type())) {
            return checkPlacements(activity, placements);
        }
        if (!TYPE_ACTIVITY.equals(activity.type())) {
            throw new PageBlockNotFoundException();
        }
        List<PageBlock> answers = blocks.findChildren(activityId);
        if (!ActivityContent.isPlayable(activity.content(), answers)) {
            throw new PageBlockNotFoundException();
        }
        if (buttonId == null || answers.stream().noneMatch(a -> a.id().equals(buttonId))) {
            throw new IllegalArgumentException("Elige una de las respuestas.");
        }
        if (!buttonId.equals(ActivityContent.correctButtonId(activity.content()))) {
            return new CheckAnswerResponse(false, null);
        }
        String explanation = ActivityContent.explanation(activity.content());
        return new CheckAnswerResponse(true, explanation.isEmpty() ? null : explanation);
    }

    /** A fill-in activity: right when the typed text matches an accepted answer. */
    private CheckAnswerResponse checkTyped(PageBlock block, String answer) {
        if (!FillAnswerContent.isPlayable(block.content())) {
            throw new PageBlockNotFoundException();
        }
        if (answer == null) {
            throw new IllegalArgumentException("Escribe tu respuesta.");
        }
        if (!FillAnswerContent.matches(block.content(), answer)) {
            return new CheckAnswerResponse(false, null);
        }
        String explanation = FillAnswerContent.explanation(block.content());
        return new CheckAnswerResponse(true, explanation.isEmpty() ? null : explanation);
    }

    /** A true/false activity: right when the visitor's choice equals the stored correct value. */
    private CheckAnswerResponse checkChoice(PageBlock block, Boolean choice) {
        if (!TrueFalseContent.isPlayable(block.content())) {
            throw new PageBlockNotFoundException();
        }
        if (choice == null) {
            throw new IllegalArgumentException("Elige verdadero o falso.");
        }
        if (!TrueFalseContent.matches(block.content(), choice)) {
            return new CheckAnswerResponse(false, null);
        }
        String explanation = TrueFalseContent.explanation(block.content());
        return new CheckAnswerResponse(true, explanation.isEmpty() ? null : explanation);
    }

    /** A drag-and-drop activity: right when every blank holds one of its accepted chips. */
    private CheckAnswerResponse checkPlacements(PageBlock block, List<String> placements) {
        if (!DragDropContent.isPlayable(block.content())) {
            throw new PageBlockNotFoundException();
        }
        if (placements == null || placements.size() != DragDropContent.blankCount(block.content())) {
            throw new IllegalArgumentException("Rellena los huecos de la actividad.");
        }
        if (!DragDropContent.matches(block.content(), placements)) {
            return new CheckAnswerResponse(false, null);
        }
        String explanation = DragDropContent.explanation(block.content());
        return new CheckAnswerResponse(true, explanation.isEmpty() ? null : explanation);
    }

    /**
     * Public, read-only: the first accepted answer of a fill-in activity plus its explanation (spec 070
     * "Mostrar respuesta"). Not found for any other block or one visitors cannot play yet.
     */
    @Transactional(readOnly = true)
    public RevealAnswerResponse reveal(UUID blockId) {
        PageBlock block = blocks.findById(blockId).orElseThrow(PageBlockNotFoundException::new);
        if (!TYPE_FILL_ANSWER.equals(block.type()) || !FillAnswerContent.isPlayable(block.content())) {
            throw new PageBlockNotFoundException();
        }
        String explanation = FillAnswerContent.explanation(block.content());
        return new RevealAnswerResponse(FillAnswerContent.firstAnswer(block.content()),
                explanation.isEmpty() ? null : explanation);
    }

    public PageBlockAdminResponse create(UUID pageId, String type, JsonNode content, UUID imageId,
                                         UUID parentId) {
        var page = pages.findById(pageId).orElseThrow(LessonPageNotFoundException::new);
        pages.lockPage(pageId);
        if (lessons.findById(page.lessonId()).map(l -> l.kind() == LessonKind.THEORY).orElse(false)) {
            String parentType = parentId == null ? null
                    : blocks.findById(parentId).orElseThrow(PageBlockNotFoundException::new).type();
            if (!TheoryBlocks.isAllowed(type, parentType)) {
                throw new IllegalArgumentException(
                        "Las lecciones de teoría solo admiten texto, imágenes y grupos.");
            }
        }
        JsonNode normalized = normalizeContent(type, content, true);
        if (TYPE_DRAG_DROP.equals(type) && parentId != null) {
            throw new IllegalArgumentException("Una actividad de arrastrar solo puede estar en la página, no dentro de un grupo.");
        }
        if (TYPE_TRUE_FALSE.equals(type) && parentId != null) {
            throw new IllegalArgumentException("Una actividad de verdadero/falso solo puede estar en la página, no dentro de un grupo.");
        }
        if (TYPE_FILL_ANSWER.equals(type) && parentId != null) {
            throw new IllegalArgumentException("Una actividad de completar solo puede estar en la página, no dentro de un grupo.");
        }
        if (TYPE_ACTIVITY.equals(type) && ActivityContent.correctButtonId(normalized) != null) {
            throw new IllegalArgumentException("La respuesta correcta debe ser uno de los botones de la actividad.");
        }
        requirePictureImages(type, normalized);
        if (TYPE_IMAGE.equals(type)) {
            if (imageId == null) {
                throw new IllegalArgumentException("Falta la imagen del bloque.");
            }
            images.findById(imageId).orElseThrow(LessonImageNotFoundException::new);
        } else if (imageId != null) {
            throw new IllegalArgumentException("Solo los bloques de imagen llevan una imagen.");
        }
        int displayOrder;
        if (parentId != null) {
            if (isContainer(type)) {
                throw new IllegalArgumentException("Un grupo o una actividad no puede estar dentro de otro.");
            }
            PageBlock parent = blocks.findById(parentId).orElseThrow(PageBlockNotFoundException::new);
            if (!isContainer(parent.type()) || !parent.lessonPageId().equals(pageId)) {
                throw new IllegalArgumentException(
                        "El bloque de destino no es un grupo ni una actividad de esta página.");
            }
            displayOrder = blocks.countChildren(parentId);
            if (TYPE_ACTIVITY.equals(parent.type())) {
                if (!TYPE_BUTTON.equals(type)) {
                    throw new IllegalArgumentException("Una actividad solo contiene botones (sus respuestas).");
                }
                if (displayOrder >= ActivityContent.MAX_ANSWERS) {
                    throw new ActivityFullException();
                }
            } else if (displayOrder >= MAX_GROUP_CHILDREN) {
                throw new GroupFullException();
            }
        } else {
            displayOrder = blocks.countTopLevel(pageId);
        }
        if (blocks.countByPage(pageId) >= MAX_BLOCKS) {
            throw new PageBlockLimitException();
        }
        try {
            return adminOf(blocks.insert(pageId, type, normalized, displayOrder, imageId, parentId));
        } catch (DataIntegrityViolationException e) {
            // The image was deleted between the check and the insert.
            throw new LessonImageNotFoundException();
        }
    }

    public PageBlockAdminResponse update(UUID id, JsonNode content, UUID imageId) {
        PageBlock block = lockAndReload(id);
        if (imageId != null) {
            if (!TYPE_IMAGE.equals(block.type())) {
                throw new IllegalArgumentException("Solo los bloques de imagen llevan una imagen.");
            }
            images.findById(imageId).orElseThrow(LessonImageNotFoundException::new);
        }
        JsonNode normalized = normalizeContent(block.type(), content, false);
        if (TYPE_ACTIVITY.equals(block.type())) {
            UUID correct = ActivityContent.correctButtonId(normalized);
            if (correct != null && blocks.findChildren(id).stream().noneMatch(c -> c.id().equals(correct))) {
                throw new IllegalArgumentException(
                        "La respuesta correcta debe ser uno de los botones de la actividad.");
            }
        }
        requirePictureImages(block.type(), normalized);
        blocks.updateContent(id, normalized);
        if (imageId != null) {
            try {
                blocks.setImage(id, imageId);
            } catch (DataIntegrityViolationException e) {
                throw new LessonImageNotFoundException();
            }
        }
        return adminOf(blocks.findById(id).orElseThrow(PageBlockNotFoundException::new));
    }

    /** Deleting a group deletes its children too (FK cascade). */
    public void delete(UUID id) {
        PageBlock block = lockAndReload(id);
        blocks.deleteById(id);
        if (block.parentBlockId() != null) {
            clearCorrectIfAnswer(block.parentBlockId(), id);
            compactChildren(block.parentBlockId());
        } else {
            compactTopLevel(block.lessonPageId());
        }
    }

    /**
     * Takes the page's complete arrangement (top-level rows top to bottom, each row left to right,
     * plus each group's children); any mismatch, empty row, row over {@link PageLayout#MAX_PER_ROW},
     * nested group or group over {@link PageLayout#MAX_GROUP_CHILDREN} is refused.
     */
    public List<PageBlockAdminResponse> applyLayout(UUID pageId, List<List<UUID>> rows,
                                                    Map<UUID, List<List<UUID>>> groups) {
        pages.findById(pageId).orElseThrow(LessonPageNotFoundException::new);
        pages.lockPage(pageId);
        Map<UUID, String> typeById = new HashMap<>();
        List<PageBlock> existing = blocks.findByPage(pageId);
        for (PageBlock b : existing) {
            typeById.put(b.id(), b.type());
        }
        PageLayout.validate(rows, groups, typeById);
        int order = 0;
        for (int r = 0; r < rows.size(); r++) {
            for (UUID id : rows.get(r)) {
                blocks.setPlacement(id, null, order++, r);
            }
        }
        if (groups != null) {
            for (Map.Entry<UUID, List<List<UUID>>> entry : groups.entrySet()) {
                int i = 0;
                List<List<UUID>> childRows = entry.getValue() == null ? List.of() : entry.getValue();
                for (int r = 0; r < childRows.size(); r++) {
                    for (UUID id : childRows.get(r)) {
                        blocks.setPlacement(id, entry.getKey(), i++, r);
                    }
                }
            }
        }
        // An activity whose correct answer was moved out of it has no correct answer any more.
        for (PageBlock b : existing) {
            UUID correct = TYPE_ACTIVITY.equals(b.type()) ? ActivityContent.correctButtonId(b.content()) : null;
            if (correct == null) {
                continue;
            }
            boolean stillInside = groups != null && groups.getOrDefault(b.id(), List.of()).stream()
                    .anyMatch(row -> row.contains(correct));
            if (!stillInside) {
                blocks.updateContent(b.id(), withoutCorrect(b.content()));
            }
        }
        return topLevelAdmin(pageId);
    }

    /**
     * Removes the group and keeps its children: each becomes its own top-level row, in order, where
     * the group was (blocks that shared the group's row stay together in a row just before them).
     */
    public List<PageBlockAdminResponse> ungroup(UUID id) {
        PageBlock group = lockAndReload(id);
        if (!TYPE_GROUP.equals(group.type())) {
            throw new IllegalArgumentException("Solo se puede desagrupar un grupo.");
        }
        UUID pageId = group.lessonPageId();
        List<PageBlock> children = blocks.findChildren(id);
        // Top-level rows (as lists of ids), with the group's row replaced as described above.
        Map<Integer, List<UUID>> byRow = new LinkedHashMap<>();
        for (PageBlock b : blocks.findTopLevel(pageId)) {
            byRow.computeIfAbsent(b.rowIndex(), k -> new ArrayList<>()).add(b.id());
        }
        List<List<UUID>> rows = new ArrayList<>();
        for (List<UUID> row : byRow.values()) {
            if (!row.contains(id)) {
                rows.add(row);
                continue;
            }
            row.remove(id);
            if (!row.isEmpty()) {
                rows.add(row);
            }
            for (PageBlock child : children) {
                rows.add(new ArrayList<>(List.of(child.id())));
            }
        }
        // Detach the children first: deleting the group would cascade to them.
        for (PageBlock child : children) {
            blocks.setPlacement(child.id(), null, 0, 0);
        }
        blocks.deleteById(id);
        int order = 0;
        for (int r = 0; r < rows.size(); r++) {
            for (UUID blockId : rows.get(r)) {
                blocks.setPlacement(blockId, null, order++, r);
            }
        }
        return topLevelAdmin(pageId);
    }
    /** If the activity named its correct answer {@code removedId}, which is gone, it has none now. */
    private void clearCorrectIfAnswer(UUID activityId, UUID removedId) {
        blocks.findById(activityId).ifPresent(parent -> {
            if (TYPE_ACTIVITY.equals(parent.type())
                    && removedId.equals(ActivityContent.correctButtonId(parent.content()))) {
                blocks.updateContent(activityId, withoutCorrect(parent.content()));
            }
        });
    }

    private static JsonNode withoutCorrect(JsonNode content) {
        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", content.path("prompt").asText(""));
        node.put("explanation", content.path("explanation").asText(""));
        node.putNull("correctButtonId");
        return node;
    }

    private static boolean isContainer(String type) {
        return TYPE_GROUP.equals(type) || TYPE_ACTIVITY.equals(type);
    }

    /** Finds the block, locks its page, then re-reads it so decisions use locked state. */
    private PageBlock lockAndReload(UUID id) {
        PageBlock block = blocks.findById(id).orElseThrow(PageBlockNotFoundException::new);
        pages.lockPage(block.lessonPageId());
        return blocks.findById(id).orElseThrow(PageBlockNotFoundException::new);
    }

    /**
     * Rewrites top-level positions as 0..n-1 and rows as 0..r-1 in current order, keeping which
     * blocks share a row (a row left empty disappears; a row left with one block is a normal row).
     */
    private void compactTopLevel(UUID pageId) {
        compact(blocks.findTopLevel(pageId), null);
    }

    /** Same for a group's children (rows of 1..2). */
    private void compactChildren(UUID groupId) {
        compact(blocks.findChildren(groupId), groupId);
    }

    private void compact(List<PageBlock> list, UUID parentId) {
        int row = -1;
        int lastOriginalRow = -1;
        for (int i = 0; i < list.size(); i++) {
            PageBlock b = list.get(i);
            if (b.rowIndex() != lastOriginalRow) {
                row++;
                lastOriginalRow = b.rowIndex();
            }
            if (b.displayOrder() != i || b.rowIndex() != row) {
                blocks.setPlacement(b.id(), parentId, i, row);
            }
        }
    }

    /** The pictures of a picture-layout drag-and-drop activity must exist in the image library. */
    private void requirePictureImages(String type, JsonNode normalized) {
        if (TYPE_DRAG_DROP.equals(type)) {
            for (UUID imageId : DragDropContent.imageIds(normalized)) {
                images.findById(imageId).orElseThrow(LessonImageNotFoundException::new);
            }
        }
    }

    /** Per-type validation + normalization; the only way content reaches the database. */
    private static JsonNode normalizeContent(String type, JsonNode content, boolean allowEmptyAnswers) {
        if (TYPE_IMAGE.equals(type)) {
            return normalizeImageContent(content);
        }
        if (TYPE_BUTTON.equals(type)) {
            return ButtonContent.normalize(content);
        }
        if (TYPE_TEXT_INPUT.equals(type)) {
            return TextInputContent.normalize(content);
        }
        if (TYPE_ACTIVITY.equals(type)) {
            return ActivityContent.normalize(content);
        }
        if (TYPE_FILL_ANSWER.equals(type)) {
            return FillAnswerContent.normalize(content, allowEmptyAnswers);
        }
        if (TYPE_TRUE_FALSE.equals(type)) {
            return TrueFalseContent.normalize(content, allowEmptyAnswers);
        }
        if (TYPE_DRAG_DROP.equals(type)) {
            return DragDropContent.normalize(content, allowEmptyAnswers);
        }
        if (TYPE_GROUP.equals(type)) {
            return MAPPER.createObjectNode();
        }
        if (!TYPE_TEXT.equals(type)) {
            throw new IllegalArgumentException("Tipo de bloque no válido.");
        }
        JsonNode doc = RichTextDocument.normalize(content);
        if (!RichTextDocument.hasVisibleText(doc)) {
            throw new IllegalArgumentException("El texto no puede estar vacío.");
        }
        if (RichTextDocument.visibleLength(doc) > MAX_TEXT_LENGTH) {
            throw new IllegalArgumentException(
                    "El texto no puede superar los " + MAX_TEXT_LENGTH + " caracteres.");
        }
        return doc;
    }

    /** IMAGE content is just plain-text alt + caption, each trimmed, control-free and ≤ 200. */
    private static JsonNode normalizeImageContent(JsonNode content) {
        ObjectNode node = MAPPER.createObjectNode();
        node.put("alt", cleanText(content == null ? null : content.get("alt"), "La descripción"));
        node.put("caption", cleanText(content == null ? null : content.get("caption"), "El pie de foto"));
        return node;
    }

    private static String cleanText(JsonNode value, String label) {
        String raw = value == null || !value.isTextual() ? "" : value.asText();
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < raw.length(); i++) {
            char c = raw.charAt(i);
            if (c == '\n' || c == '\r' || c == '\t') {
                sb.append(' ');
            } else if (!Character.isISOControl(c)) {
                sb.append(c);
            }
        }
        String text = sb.toString().trim();
        if (text.length() > MAX_IMAGE_TEXT_LENGTH) {
            throw new IllegalArgumentException(
                    label + " no puede superar los " + MAX_IMAGE_TEXT_LENGTH + " caracteres.");
        }
        return text;
    }

    /** The page's top-level blocks, each GROUP carrying its children. */
    private List<PageBlockAdminResponse> topLevelAdmin(UUID pageId) {
        Map<UUID, List<PageBlock>> childrenByGroup = new HashMap<>();
        List<PageBlock> top = new ArrayList<>();
        for (PageBlock b : blocks.findByPage(pageId)) {
            if (b.parentBlockId() == null) {
                top.add(b);
            } else {
                childrenByGroup.computeIfAbsent(b.parentBlockId(), k -> new ArrayList<>()).add(b);
            }
        }
        return top.stream()
                .map(b -> toAdmin(b, isContainer(b.type())
                        ? childrenByGroup.getOrDefault(b.id(), List.of()) : null))
                .toList();
    }

    private PageBlockAdminResponse adminOf(PageBlock b) {
        return toAdmin(b, isContainer(b.type()) ? blocks.findChildren(b.id()) : null);
    }

    /** Admin content: as stored, plus (picture layout) each picture's current image version. */
    private JsonNode adminContent(PageBlock b) {
        if (!TYPE_DRAG_DROP.equals(b.type()) || !DragDropContent.isPictures(b.content())) {
            return b.viewContent();
        }
        ObjectNode copy = ((ObjectNode) b.viewContent()).deepCopy();
        return DragDropContent.withPictures(b.content(), copy,
                images.findVersions(DragDropContent.imageIds(b.content())));
    }

    /** {@code children} is non-null only for a GROUP or ACTIVITY (then listed in order). */
    private PageBlockAdminResponse toAdmin(PageBlock b, List<PageBlock> children) {
        return new PageBlockAdminResponse(b.id(), b.lessonPageId(), b.type(), adminContent(b),
                b.displayOrder() + 1, b.rowIndex() + 1, b.createdAt(), b.updatedAt(),
                children == null ? null
                        : children.stream().map(c -> toAdmin(c, null)).toList());
    }
}
