package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.kuky.backend.lessons.dto.CheckAnswerResponse;
import com.kuky.backend.lessons.dto.PageBlockAdminResponse;
import com.kuky.backend.lessons.dto.RevealAnswerResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.kuky.backend.lessons.exception.GroupFullException;
import com.kuky.backend.lessons.exception.LessonAudioNotFoundException;
import com.kuky.backend.lessons.exception.LessonImageNotFoundException;
import com.kuky.backend.lessons.exception.LessonPageNotFoundException;
import com.kuky.backend.lessons.exception.PageBlockLimitException;
import com.kuky.backend.lessons.exception.PageBlockNotFoundException;
import com.kuky.backend.lessons.model.LessonKind;
import com.kuky.backend.lessons.model.PageBlock;
import com.kuky.backend.lessons.repository.LessonRepository;
import com.kuky.backend.lessons.repository.LessonAudioRepository;
import com.kuky.backend.lessons.repository.LessonImageRepository;
import com.kuky.backend.lessons.repository.LessonPageRepository;
import com.kuky.backend.lessons.repository.BlockSet;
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
    static final String TYPE_DRAG_DROP_LINKED = "DRAG_DROP_LINKED";
    static final String TYPE_MULTI_BLANK = "MULTI_BLANK";
    static final String TYPE_MATCHING = "MATCHING";
    static final String TYPE_SORT = "SORT";
    static final String TYPE_CLASSIFY = "CLASSIFY";
    static final String TYPE_FIND_ERRORS = "FIND_ERRORS";
    static final String TYPE_GROUP = "GROUP";
    static final String TYPE_CHAT = "CHAT";
    static final String TYPE_SCENE = "SCENE";
    static final String TYPE_FLIP_CARD = "FLIP_CARD";
    static final int MAX_GROUP_CHILDREN = PageLayout.MAX_GROUP_CHILDREN;
    private static final ObjectMapper MAPPER = new ObjectMapper();

    private final PageBlockRepository blocks;
    private final LessonPageRepository pages;
    private final LessonImageRepository images;
    private final LessonRepository lessons;
    private final LessonAudioRepository audio;

    public PageBlockService(PageBlockRepository blocks, LessonPageRepository pages,
                            LessonImageRepository images, LessonRepository lessons,
                            LessonAudioRepository audio) {
        this.blocks = blocks;
        this.pages = pages;
        this.images = images;
        this.lessons = lessons;
        this.audio = audio;
    }

    @Transactional(readOnly = true)
    public List<PageBlockAdminResponse> listAdmin(UUID pageId) {
        pages.findById(pageId).orElseThrow(LessonPageNotFoundException::new);
        return topLevelAdmin(pageId);
    }

    /**
     * Public, read-only: is {@code answerId} (a linked button or image; {@code buttonId} is its older
     * alias, still accepted — spec 088) the correct answer of an activity? A wrong answer
     * reveals nothing else; the explanation is returned only with a correct one. An activity that
     * visitors cannot see yet (fewer than 2 answers, or none marked correct) is "not found".
     * Always evaluated against the PUBLISHED version of the page (spec 079): a block that exists only
     * in the teacher's draft is "not found", and draft answer keys never decide a visitor's answer.
     */
    @Transactional(readOnly = true)
    public CheckAnswerResponse check(UUID activityId, UUID answerId, UUID buttonId, String answer,
                                      List<String> placements, List<String> typedAnswers,
                                      List<String> pairs, List<String> order, List<String> assignments,
                                      List<String> selected, Integer step, Integer option) {
        PageBlock activity = blocks.findById(activityId, BlockSet.PUBLISHED).orElseThrow(PageBlockNotFoundException::new);
        if (ChatContent.isConversation(activity.type())) {
            return checkChat(activity, step, option, answer);
        }
        if (TYPE_SORT.equals(activity.type())) {
            return checkSort(activity, order);
        }
        if (TYPE_FIND_ERRORS.equals(activity.type())) {
            return checkFindErrors(activity, selected);
        }
        if (TYPE_CLASSIFY.equals(activity.type())) {
            return checkClassify(activity, assignments);
        }
        if (TYPE_FILL_ANSWER.equals(activity.type())) {
            return checkTyped(activity, answer);
        }
        if (TYPE_MULTI_BLANK.equals(activity.type())) {
            return checkMultiBlank(activity, typedAnswers);
        }
        if (TYPE_MATCHING.equals(activity.type())) {
            return checkMatching(activity, pairs);
        }
        if (TYPE_DRAG_DROP_LINKED.equals(activity.type())) {
            return checkLinkedPlacements(activity, placements);
        }
        if (!TYPE_ACTIVITY.equals(activity.type())) {
            throw new PageBlockNotFoundException();
        }
        List<UUID> answers = ActivityContent.existingAnswers(activity.content(),
                blocks.findByPage(activity.lessonPageId(), BlockSet.PUBLISHED));
        if (!ActivityContent.isPlayable(activity.content(), answers)) {
            throw new PageBlockNotFoundException();
        }
        if (answerId != null && buttonId != null && !answerId.equals(buttonId)) {
            throw new IllegalArgumentException("Elige una sola respuesta.");
        }
        UUID chosen = answerId != null ? answerId : buttonId;
        if (chosen == null || !answers.contains(chosen)) {
            throw new IllegalArgumentException("Elige una de las respuestas.");
        }
        if (!chosen.equals(ActivityContent.correctButtonId(activity.content()))) {
            return new CheckAnswerResponse(false, null);
        }
        String explanation = ActivityContent.explanation(activity.content());
        return new CheckAnswerResponse(true, explanation.isEmpty() ? null : explanation);
    }

    /** A fill-in activity: right when the typed text matches an accepted answer. */
    private CheckAnswerResponse checkTyped(PageBlock block, String answer) {
        if (!FillAnswerContent.isPlayable(block.content(), blocks.findByPage(block.lessonPageId(), BlockSet.PUBLISHED))) {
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


    /** A multi-blank activity (spec 076-multi-blank): per-box results; right when every linked box is. */
    private CheckAnswerResponse checkMultiBlank(PageBlock block, List<String> answers) {
        List<PageBlock> page = blocks.findByPage(block.lessonPageId(), BlockSet.PUBLISHED);
        if (!MultiBlankContent.isPlayable(block.content(), page)) {
            throw new PageBlockNotFoundException();
        }
        if (answers == null
                || answers.size() != MultiBlankContent.existingInputIds(block.content(), page).size()) {
            throw new IllegalArgumentException("Rellena todos los huecos de la actividad.");
        }
        List<Boolean> results = MultiBlankContent.check(block.content(), page, answers);
        if (results.contains(false)) {
            return new CheckAnswerResponse(false, null, results);
        }
        String explanation = MultiBlankContent.explanation(block.content());
        return new CheckAnswerResponse(true, explanation.isEmpty() ? null : explanation, results);
    }

    /** A matching activity (spec 077): per-left-item results; right when every pair is. */
    private CheckAnswerResponse checkMatching(PageBlock block, List<String> pairs) {
        List<PageBlock> page = blocks.findByPage(block.lessonPageId(), BlockSet.PUBLISHED);
        if (!MatchingContent.isPlayable(block.content(), page)) {
            throw new PageBlockNotFoundException();
        }
        if (pairs == null || pairs.size() != MatchingContent.existingLeft(block.content(), page).size()) {
            throw new IllegalArgumentException("Empareja todos los elementos de la actividad.");
        }
        boolean[] right = MatchingContent.check(block.content(), page, pairs);
        List<Boolean> results = new ArrayList<>();
        boolean all = true;
        for (boolean b : right) {
            results.add(b);
            all &= b;
        }
        if (!all) {
            return new CheckAnswerResponse(false, null, results);
        }
        String explanation = MatchingContent.explanation(block.content());
        return new CheckAnswerResponse(true, explanation.isEmpty() ? null : explanation, results);
    }

    /** A classify activity (spec 087): per-item results (public item order); right when every item is. */
    private CheckAnswerResponse checkClassify(PageBlock block, List<String> assignments) {
        List<PageBlock> page = blocks.findByPage(block.lessonPageId(), BlockSet.PUBLISHED);
        if (!ClassifyContent.isPlayable(block.content(), page)) {
            throw new PageBlockNotFoundException();
        }
        boolean[] right = ClassifyContent.check(block.content(), page, assignments);
        List<Boolean> results = new ArrayList<>();
        boolean all = true;
        for (boolean b : right) {
            results.add(b);
            all &= b;
        }
        if (!all) {
            return new CheckAnswerResponse(false, null, results);
        }
        String explanation = ClassifyContent.explanation(block.content());
        return new CheckAnswerResponse(true, explanation.isEmpty() ? null : explanation, results);
    }

    /**
     * A find-the-errors activity (spec 089): right/wrong per marked block only (unmarked errors are never
     * revealed); right when every mark is an error, then with the explanation and the corrections.
     */
    private CheckAnswerResponse checkFindErrors(PageBlock block, List<String> selected) {
        List<PageBlock> page = blocks.findByPage(block.lessonPageId(), BlockSet.PUBLISHED);
        if (!FindErrorsContent.isPlayable(block.content(), page)) {
            throw new PageBlockNotFoundException();
        }
        boolean[] right = FindErrorsContent.check(block.content(), page, selected);
        List<Boolean> results = new ArrayList<>();
        boolean all = true;
        for (boolean b : right) {
            results.add(b);
            all &= b;
        }
        if (!all) {
            return new CheckAnswerResponse(false, null, results);
        }
        String explanation = FindErrorsContent.explanation(block.content());
        Map<String, String> corrections = FindErrorsContent.corrections(block.content(), page);
        return new CheckAnswerResponse(true, explanation.isEmpty() ? null : explanation, results,
                corrections.isEmpty() ? null : corrections);
    }

    /** One reply of a chat or a scene (specs 098, 099); a right one brings the messages that follow. */
    private CheckAnswerResponse checkChat(PageBlock block, Integer step, Integer option, String answer) {
        JsonNode reply = chatReply(block, step);
        if (!ChatContent.isRight(reply, option, answer)) {
            return new CheckAnswerResponse(false, null);
        }
        return new CheckAnswerResponse(true, chatExplanation(block, step), null, null,
                ChatContent.next(block.viewContent(), step));
    }

    /** The expected reply at {@code step}; not found when visitors cannot play the conversation or nothing is asked there. */
    private static JsonNode chatReply(PageBlock block, Integer step) {
        boolean playable = TYPE_SCENE.equals(block.type())
                ? SceneContent.isPlayable(block.content()) : ChatContent.isPlayable(block.content());
        if (!playable) {
            throw new PageBlockNotFoundException();
        }
        if (step == null) {
            throw new IllegalArgumentException("Falta el mensaje que se responde.");
        }
        JsonNode reply = ChatContent.replyAt(block.content(), step);
        if (reply == null) {
            // The page was republished with another conversation while this one was open.
            throw new PageBlockNotFoundException();
        }
        return reply;
    }

    /** Only once nothing more is asked, and only when there is one. */
    private static String chatExplanation(PageBlock block, int step) {
        String explanation = block.content().path("explanation").asText("");
        return explanation.isEmpty() || !ChatContent.endsAfter(block.content(), step) ? null : explanation;
    }

    /** A sort activity (spec 086): per-position results; right when every position is. */
    private CheckAnswerResponse checkSort(PageBlock block, List<String> order) {
        List<PageBlock> page = blocks.findByPage(block.lessonPageId(), BlockSet.PUBLISHED);
        if (!SortContent.isPlayable(block.content(), page)) {
            throw new PageBlockNotFoundException();
        }
        boolean[] right = SortContent.check(block.content(), page, order);
        List<Boolean> results = new ArrayList<>();
        boolean all = true;
        for (boolean b : right) {
            results.add(b);
            all &= b;
        }
        if (!all) {
            return new CheckAnswerResponse(false, null, results);
        }
        String explanation = SortContent.explanation(block.content());
        return new CheckAnswerResponse(true, explanation.isEmpty() ? null : explanation, results);
    }

    /**
     * A linked drag-and-drop activity (spec 075): right when every target holds one of its accepted
     * items and no item sits in two targets. Not found while it is not playable. Only an instant
     * activity, which checks unfinished arrangements item by item, also gets right/wrong per target.
     */
    private CheckAnswerResponse checkLinkedPlacements(PageBlock block, List<String> placements) {
        List<PageBlock> page = blocks.findByPage(block.lessonPageId(), BlockSet.PUBLISHED);
        if (!LinkedDragDropContent.isPlayable(block.content(), page)) {
            throw new PageBlockNotFoundException();
        }
        if (placements == null
                || placements.size() != LinkedDragDropContent.existingTargets(block.content(), page).size()) {
            throw new IllegalArgumentException("Rellena todos los destinos de la actividad.");
        }
        List<Boolean> results = LinkedDragDropContent.isInstant(block.content())
                ? LinkedDragDropContent.results(block.content(), page, placements) : null;
        if (!LinkedDragDropContent.matches(block.content(), page, placements)) {
            return new CheckAnswerResponse(false, null, results);
        }
        String explanation = LinkedDragDropContent.explanation(block.content());
        return new CheckAnswerResponse(true, explanation.isEmpty() ? null : explanation, results);
    }

    /**
     * Public, read-only: the first accepted answer of a fill-in activity plus its explanation (spec 070
     * "Mostrar respuesta"). Not found for any other block or one visitors cannot play yet.
     */
    @Transactional(readOnly = true)
    public RevealAnswerResponse reveal(UUID blockId, Integer step) {
        PageBlock block = blocks.findById(blockId, BlockSet.PUBLISHED).orElseThrow(PageBlockNotFoundException::new);
        if (ChatContent.isConversation(block.type())) {
            JsonNode reply = chatReply(block, step);
            if (!"TEXT".equals(reply.path("kind").asText())) {
                throw new IllegalArgumentException("Solo se muestra la respuesta de los mensajes que se escriben.");
            }
            return new RevealAnswerResponse(FillAnswerContent.firstAnswer(reply), chatExplanation(block, step),
                    null, null, null, null, null, ChatContent.next(block.viewContent(), step));
        }
        if (TYPE_SORT.equals(block.type())) {
            List<PageBlock> page = blocks.findByPage(block.lessonPageId(), BlockSet.PUBLISHED);
            if (!SortContent.isPlayable(block.content(), page)) {
                throw new PageBlockNotFoundException();
            }
            String explanation = SortContent.explanation(block.content());
            return new RevealAnswerResponse(null, explanation.isEmpty() ? null : explanation, null,
                    SortContent.revealOrder(block.content(), page));
        }
        if (TYPE_FIND_ERRORS.equals(block.type())) {
            List<PageBlock> page = blocks.findByPage(block.lessonPageId(), BlockSet.PUBLISHED);
            if (!FindErrorsContent.isPlayable(block.content(), page)) {
                throw new PageBlockNotFoundException();
            }
            String explanation = FindErrorsContent.explanation(block.content());
            Map<String, String> corrections = FindErrorsContent.corrections(block.content(), page);
            return new RevealAnswerResponse(null, explanation.isEmpty() ? null : explanation, null, null, null,
                    FindErrorsContent.errorIds(block.content(), page).stream().map(UUID::toString).toList(),
                    corrections.isEmpty() ? null : corrections);
        }
        if (TYPE_CLASSIFY.equals(block.type())) {
            List<PageBlock> page = blocks.findByPage(block.lessonPageId(), BlockSet.PUBLISHED);
            if (!ClassifyContent.isPlayable(block.content(), page)) {
                throw new PageBlockNotFoundException();
            }
            String explanation = ClassifyContent.explanation(block.content());
            return new RevealAnswerResponse(null, explanation.isEmpty() ? null : explanation, null, null,
                    ClassifyContent.revealAssignments(block.content(), page));
        }
        if (TYPE_MATCHING.equals(block.type())) {
            List<PageBlock> page = blocks.findByPage(block.lessonPageId(), BlockSet.PUBLISHED);
            if (!MatchingContent.isPlayable(block.content(), page)) {
                throw new PageBlockNotFoundException();
            }
            String explanation = MatchingContent.explanation(block.content());
            return new RevealAnswerResponse(null, explanation.isEmpty() ? null : explanation,
                    MatchingContent.revealPairs(block.content(), page));
        }
        if (!TYPE_FILL_ANSWER.equals(block.type())
                || !FillAnswerContent.isPlayable(block.content(), blocks.findByPage(block.lessonPageId(), BlockSet.PUBLISHED))) {
            throw new PageBlockNotFoundException();
        }
        String explanation = FillAnswerContent.explanation(block.content());
        return new RevealAnswerResponse(FillAnswerContent.firstAnswer(block.content()),
                explanation.isEmpty() ? null : explanation);
    }

    public PageBlockAdminResponse create(UUID pageId, String type, JsonNode content, UUID imageId,
                                         UUID parentId) {
        var page = pages.findById(pageId).orElseThrow(LessonPageNotFoundException::new);
        lockForEdit(pageId);
        if (lessons.findById(page.lessonId()).map(l -> l.kind() == LessonKind.THEORY).orElse(false)) {
            String parentType = parentId == null ? null
                    : blocks.findById(parentId).orElseThrow(PageBlockNotFoundException::new).type();
            if (!TheoryBlocks.isAllowed(type, parentType)) {
                throw new IllegalArgumentException(
                        "Las lecciones de teoría solo admiten texto, imágenes, tarjetas interactivas y grupos.");
            }
        }
        UUID audioId = requireAudio(type, content);
        FlipCardContent.Normalized card = TYPE_FLIP_CARD.equals(type)
                ? FlipCardContent.normalize(content, true) : null;
        JsonNode normalized = card != null ? card.content() : normalizeContent(type, content, true);
        if (card != null) {
            requireCardImages(card);
        }
        if (TYPE_DRAG_DROP_LINKED.equals(type)) {
            if (parentId != null) {
                throw new IllegalArgumentException("Una actividad de arrastrar con bloques solo puede estar en la página, no dentro de un grupo.");
            }
            requireLinks(pageId, null, type, normalized);
        }
        if (TYPE_MATCHING.equals(type)) {
            if (parentId != null) {
                throw new IllegalArgumentException("Una actividad de emparejar solo puede estar en la página, no dentro de un grupo.");
            }
            requireLinks(pageId, null, type, normalized);
        }
        if (TYPE_SORT.equals(type)) {
            if (parentId != null) {
                throw new IllegalArgumentException("Una actividad de ordenar solo puede estar en la página, no dentro de un grupo.");
            }
            requireLinks(pageId, null, type, normalized);
        }
        if (TYPE_CLASSIFY.equals(type)) {
            if (parentId != null) {
                throw new IllegalArgumentException("Una actividad de clasificar solo puede estar en la página, no dentro de un grupo.");
            }
            requireLinks(pageId, null, type, normalized);
        }
        if (TYPE_FIND_ERRORS.equals(type)) {
            if (parentId != null) {
                throw new IllegalArgumentException("Una actividad de encontrar errores solo puede estar en la página, no dentro de un grupo.");
            }
            requireLinks(pageId, null, type, normalized);
        }
        if (ChatContent.isConversation(type)) {
            if (parentId != null) {
                throw new IllegalArgumentException("Una conversación solo puede estar en la página, no dentro de un grupo.");
            }
            requireChatAudio(normalized);
        }
        if (TYPE_MULTI_BLANK.equals(type) && parentId != null) {
            throw new IllegalArgumentException("Una actividad de huecos solo puede estar en la página, no dentro de un grupo.");
        }
        if (TYPE_MULTI_BLANK.equals(type)) {
            requireLinks(pageId, null, type, normalized);
        }
        if (TYPE_FILL_ANSWER.equals(type) && parentId != null) {
            throw new IllegalArgumentException("Una actividad de completar solo puede estar en la página, no dentro de un grupo.");
        }
        if (TYPE_FILL_ANSWER.equals(type)) {
            requireLinks(pageId, null, type, normalized);
        }
        if (TYPE_ACTIVITY.equals(type)) {
            if (parentId != null) {
                throw new IllegalArgumentException("Una actividad solo puede estar en la página, no dentro de un grupo.");
            }
            requireLinks(pageId, null, type, normalized);
        }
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
                throw new IllegalArgumentException("El bloque de destino no es un grupo de esta página.");
            }
            displayOrder = blocks.countChildren(parentId);
            if (displayOrder >= MAX_GROUP_CHILDREN) {
                throw new GroupFullException();
            }
        } else {
            displayOrder = blocks.countTopLevel(pageId);
        }
        if (blocks.countByPage(pageId) >= MAX_BLOCKS) {
            throw new PageBlockLimitException();
        }
        try {
            PageBlock created = blocks.insert(pageId, type, normalized, displayOrder, imageId, parentId);
            if (card != null) {
                blocks.setCardImages(created.id(), card.frontImageId(), card.backImageId());
            }
            if (audioId != null) {
                setAudio(created.id(), audioId);
            }
            if (card != null || audioId != null) {
                created = blocks.findById(created.id()).orElseThrow(PageBlockNotFoundException::new);
            }
            return adminOf(created);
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
        UUID audioId = requireAudio(block.type(), content);
        FlipCardContent.Normalized card = TYPE_FLIP_CARD.equals(block.type())
                ? FlipCardContent.normalize(content, false) : null;
        JsonNode normalized = card != null ? card.content() : normalizeContent(block.type(), content, false);
        if (card != null) {
            requireCardImages(card);
            blocks.updateContent(id, normalized);
            try {
                blocks.setCardImages(id, card.frontImageId(), card.backImageId());
            } catch (DataIntegrityViolationException e) {
                // A picture was deleted between the check and the update.
                throw new LessonImageNotFoundException();
            }
            setAudio(id, audioId);
            return adminOf(blocks.findById(id).orElseThrow(PageBlockNotFoundException::new));
        }
        if (TYPE_ACTIVITY.equals(block.type()) || TYPE_DRAG_DROP_LINKED.equals(block.type())
                || TYPE_FILL_ANSWER.equals(block.type())
                || TYPE_MULTI_BLANK.equals(block.type())
                || TYPE_MATCHING.equals(block.type())
                || TYPE_SORT.equals(block.type())
                || TYPE_CLASSIFY.equals(block.type())
                || TYPE_FIND_ERRORS.equals(block.type())) {
            requireLinks(block.lessonPageId(), id, block.type(), normalized);
        }
        if (ChatContent.isConversation(block.type())) {
            requireChatAudio(normalized);
        }
        blocks.updateContent(id, normalized);
        if (BlockAudio.accepts(block.type())) {
            // Content replaces the whole block: no audioId means the button has no clip any more.
            setAudio(id, audioId);
        }
        if (imageId != null) {
            try {
                blocks.setImage(id, imageId);
            } catch (DataIntegrityViolationException e) {
                throw new LessonImageNotFoundException();
            }
        }
        return adminOf(blocks.findById(id).orElseThrow(PageBlockNotFoundException::new));
    }

    /**
     * Deleting a group deletes its children too (FK cascade); any of them linked to an activity is
     * unlinked first. Deleting an activity keeps its buttons.
     */
    public void delete(UUID id) {
        PageBlock block = lockAndReload(id);
        if (TYPE_BUTTON.equals(block.type()) || TYPE_TEXT_INPUT.equals(block.type())
                || TYPE_TEXT.equals(block.type()) || TYPE_IMAGE.equals(block.type())) {
            unlink(block.lessonPageId(), Set.of(id));
        } else if (TYPE_GROUP.equals(block.type())) {
            // The group itself may be a classify category (spec 087); its children may be items of any activity.
            Set<UUID> gone = new java.util.HashSet<>();
            gone.add(id);
            blocks.findChildren(id).forEach(c -> gone.add(c.id()));
            unlink(block.lessonPageId(), gone);
        }
        blocks.deleteById(id);
        if (block.parentBlockId() != null) {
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
        lockForEdit(pageId);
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
        // A classify activity loses the group as a category; the children keep their links.
        unlink(pageId, Set.of(id));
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
    /**
     * Spec 074/075: the links of an activity are valid when every linked block exists on this page with
     * the right type (ACTIVITY answers are BUTTONs or, since spec 088, IMAGEs; DRAG_DROP_LINKED items are
     * BUTTONs, DRAG_DROP_LINKED targets are TEXT_INPUTs) and no other activity of any kind uses it (the limits are checked by the
     * content normalizers); an ACTIVITY's correct answer, if any, is one of its answers. Always called
     * under the page lock.
     */
    private void requireLinks(UUID pageId, UUID selfId, String type, JsonNode normalized) {
        List<PageBlock> page = blocks.findByPage(pageId);
        Map<UUID, PageBlock> byId = new HashMap<>();
        for (PageBlock b : page) {
            byId.put(b.id(), b);
        }
        if (TYPE_MATCHING.equals(type)) {
            requireItemLinks(page, byId, selfId,
                    concat(MatchingContent.leftIds(normalized), MatchingContent.rightIds(normalized)));
            return;
        }
        if (TYPE_SORT.equals(type)) {
            requireItemLinks(page, byId, selfId, SortContent.itemIds(normalized));
            return;
        }
        if (TYPE_FIND_ERRORS.equals(type)) {
            requireItemLinks(page, byId, selfId, FindErrorsContent.itemIds(normalized));
            return;
        }
        if (TYPE_CLASSIFY.equals(type)) {
            // Spec 087: categories are GROUPs of this page, items BUTTON/TEXT/IMAGE; none linked elsewhere.
            List<UUID> categories = ClassifyContent.categoryIds(normalized);
            for (UUID id : categories) {
                PageBlock b = byId.get(id);
                if (b == null || !TYPE_GROUP.equals(b.type())) {
                    throw new IllegalArgumentException("Una categoría debe ser un grupo de esta página.");
                }
            }
            requireItemLinks(page, byId, selfId, concat(ClassifyContent.itemIds(normalized), categories),
                    Set.copyOf(categories));
            return;
        }
        boolean linkedDrag = TYPE_DRAG_DROP_LINKED.equals(type);
        boolean fill = TYPE_FILL_ANSWER.equals(type);
        boolean multi = TYPE_MULTI_BLANK.equals(type);
        List<UUID> buttons = fill || multi ? List.of()
                : linkedDrag ? LinkedDragDropContent.itemIds(normalized)
                : ActivityContent.answerIds(normalized);
        UUID fillInput = fill ? FillAnswerContent.inputId(normalized) : null;
        List<UUID> textInputs = multi ? MultiBlankContent.inputIds(normalized)
                : fill ? (fillInput == null ? List.of() : List.of(fillInput))
                : linkedDrag ? LinkedDragDropContent.targetIds(normalized) : List.of();
        for (UUID id : buttons) {
            PageBlock b = byId.get(id);
            if (linkedDrag) {
                if (b == null || !TYPE_BUTTON.equals(b.type())) {
                    throw new IllegalArgumentException("Un elemento debe ser un botón de esta página.");
                }
            } else if (b == null || !ActivityContent.ANSWER_TYPES.contains(b.type())) {
                // Spec 088: an ACTIVITY answer is a BUTTON or an IMAGE of this page.
                throw new IllegalArgumentException("Una respuesta debe ser un botón o una imagen de esta página.");
            }
        }
        for (UUID id : textInputs) {
            PageBlock b = byId.get(id);
            if (b == null || !TYPE_TEXT_INPUT.equals(b.type())) {
                throw new IllegalArgumentException(multi
                        ? "Un hueco debe ser un cuadro de texto de esta página."
                        : fill
                        ? "La casilla de respuesta debe ser un cuadro de texto de esta página."
                        : "Un destino debe ser un cuadro de texto de esta página.");
            }
        }
        Set<UUID> mine = new java.util.HashSet<>(buttons);
        mine.addAll(textInputs);
        for (PageBlock other : page) {
            if (other.id().equals(selfId)) {
                continue;
            }
            List<UUID> theirs = linkedIdsOf(other);
            if (theirs.stream().anyMatch(mine::contains)) {
                throw new IllegalArgumentException("Un bloque ya forma parte de otra actividad.");
            }
        }
        if (!linkedDrag && !fill && !multi) {
            UUID correct = ActivityContent.correctButtonId(normalized);
            if (correct != null && !buttons.contains(correct)) {
                throw new IllegalArgumentException(
                        "La respuesta correcta debe ser una de las respuestas de la actividad.");
            }
        }
    }

    /** Every block id an activity links, whatever its kind (empty for a block that is not an activity). */
    private static List<UUID> linkedIdsOf(PageBlock other) {
        return TYPE_ACTIVITY.equals(other.type()) ? ActivityContent.answerIds(other.content())
                : TYPE_MULTI_BLANK.equals(other.type()) ? MultiBlankContent.inputIds(other.content())
                : TYPE_SORT.equals(other.type()) ? SortContent.itemIds(other.content())
                : TYPE_FIND_ERRORS.equals(other.type()) ? FindErrorsContent.itemIds(other.content())
                : TYPE_CLASSIFY.equals(other.type())
                        ? concat(ClassifyContent.categoryIds(other.content()), ClassifyContent.itemIds(other.content()))
                : TYPE_MATCHING.equals(other.type())
                        ? concat(MatchingContent.leftIds(other.content()), MatchingContent.rightIds(other.content()))
                        : TYPE_DRAG_DROP_LINKED.equals(other.type())
                                ? concat(LinkedDragDropContent.itemIds(other.content()),
                                        LinkedDragDropContent.targetIds(other.content()))
                                : TYPE_FILL_ANSWER.equals(other.type())
                                        ? (FillAnswerContent.inputId(other.content()) == null ? List.<UUID>of()
                                                : List.of(FillAnswerContent.inputId(other.content())))
                                        : List.<UUID>of();
    }

    /**
     * Spec 077 / 086: every item of a matching or sort activity is a BUTTON, TEXT or IMAGE block of this page
     * that no other activity (of any kind) links. The ids' structure was checked by the normalizer.
     */
    private void requireItemLinks(List<PageBlock> page, Map<UUID, PageBlock> byId, UUID selfId,
                                  List<UUID> mine) {
        requireItemLinks(page, byId, selfId, mine, Set.of());
    }

    /**
     * As above; {@code typeChecked} ids (a classify activity's category groups, checked by the caller) skip
     * the item-type check but are still refused when another activity links them.
     */
    private void requireItemLinks(List<PageBlock> page, Map<UUID, PageBlock> byId, UUID selfId,
                                  List<UUID> mine, Set<UUID> typeChecked) {
        for (UUID id : mine) {
            if (typeChecked.contains(id)) {
                continue;
            }
            PageBlock b = byId.get(id);
            if (b == null || !MatchingContent.ITEM_TYPES.contains(b.type())) {
                throw new IllegalArgumentException(
                        "Un elemento debe ser un botón, un texto o una imagen de esta página.");
            }
        }
        Set<UUID> mineSet = new java.util.HashSet<>(mine);
        for (PageBlock other : page) {
            if (!other.id().equals(selfId) && linkedIdsOf(other).stream().anyMatch(mineSet::contains)) {
                throw new IllegalArgumentException("Un bloque ya forma parte de otra actividad.");
            }
        }
    }

    private static List<UUID> concat(List<UUID> a, List<UUID> b) {
        List<UUID> out = new ArrayList<>(a);
        out.addAll(b);
        return out;
    }

    /**
     * Removes {@code removed} blocks from every activity of the page (every kind): an ACTIVITY loses
     * answers, buttons or images (a lost correct answer resets); a DRAG_DROP_LINKED loses items, accepted entries and targets.
     */
    private void unlink(UUID pageId, Set<UUID> removed) {
        if (removed.isEmpty()) {
            return;
        }
        for (PageBlock b : blocks.findByPage(pageId)) {
            if (TYPE_DRAG_DROP_LINKED.equals(b.type())) {
                List<UUID> linked = concat(LinkedDragDropContent.itemIds(b.content()),
                        LinkedDragDropContent.targetIds(b.content()));
                if (linked.stream().anyMatch(removed::contains)) {
                    blocks.updateContent(b.id(), LinkedDragDropContent.without(b.content(), removed));
                }
                continue;
            }
            if (TYPE_MATCHING.equals(b.type())) {
                List<UUID> linked = concat(MatchingContent.leftIds(b.content()), MatchingContent.rightIds(b.content()));
                if (linked.stream().anyMatch(removed::contains)) {
                    blocks.updateContent(b.id(), MatchingContent.without(b.content(), removed));
                }
                continue;
            }
            if (TYPE_SORT.equals(b.type())) {
                if (SortContent.itemIds(b.content()).stream().anyMatch(removed::contains)) {
                    blocks.updateContent(b.id(), SortContent.without(b.content(), removed));
                }
                continue;
            }
            if (TYPE_FIND_ERRORS.equals(b.type())) {
                if (FindErrorsContent.itemIds(b.content()).stream().anyMatch(removed::contains)) {
                    blocks.updateContent(b.id(), FindErrorsContent.without(b.content(), removed));
                }
                continue;
            }
            if (TYPE_CLASSIFY.equals(b.type())) {
                List<UUID> linked = concat(ClassifyContent.categoryIds(b.content()),
                        ClassifyContent.itemIds(b.content()));
                if (linked.stream().anyMatch(removed::contains)) {
                    blocks.updateContent(b.id(), ClassifyContent.without(b.content(), removed));
                }
                continue;
            }
            if (TYPE_MULTI_BLANK.equals(b.type())) {
                JsonNode cleared = MultiBlankContent.without(b.content(), removed);
                if (cleared != b.content()) {
                    blocks.updateContent(b.id(), cleared);
                }
                continue;
            }
            if (TYPE_FILL_ANSWER.equals(b.type())) {
                JsonNode cleared = FillAnswerContent.without(b.content(), removed);
                if (cleared != b.content()) {
                    blocks.updateContent(b.id(), cleared);
                }
                continue;
            }
            if (!TYPE_ACTIVITY.equals(b.type())) {
                continue;
            }
            List<UUID> answers = ActivityContent.answerIds(b.content());
            if (answers.stream().noneMatch(removed::contains)) {
                continue;
            }
            UUID correct = ActivityContent.correctButtonId(b.content());
            ObjectNode node = MAPPER.createObjectNode();
            node.put("prompt", b.content().path("prompt").asText(""));
            node.put("explanation", b.content().path("explanation").asText(""));
            var ids = node.putArray("answerIds");
            answers.stream().filter(a -> !removed.contains(a)).forEach(a -> ids.add(a.toString()));
            if (correct == null || removed.contains(correct)) {
                node.putNull("correctButtonId");
            } else {
                node.put("correctButtonId", correct.toString());
            }
            if (ActivityContent.isSoundOnCorrect(b.content())) {
                node.put("soundOnCorrect", true);
            }
            blocks.updateContent(b.id(), node);
        }
    }

    private static boolean isContainer(String type) {
        return TYPE_GROUP.equals(type);
    }

    /**
     * Locks the page for a block mutation and records that its draft changed (spec 079). Every
     * mutation goes through here, so a page edited since its last publish shows "Cambios sin publicar";
     * a failed mutation rolls the flag back with it.
     */
    private void lockForEdit(UUID pageId) {
        pages.lockPage(pageId);
        pages.markDraftChanged(pageId);
    }

    /** Finds the draft block, locks its page for an edit, then re-reads it so decisions use locked state. */
    private PageBlock lockAndReload(UUID id) {
        PageBlock block = blocks.findById(id).orElseThrow(PageBlockNotFoundException::new);
        lockForEdit(block.lessonPageId());
        return blocks.findById(id).orElseThrow(PageBlockNotFoundException::new);
    }

    /**
     * Rewrites top-level positions as 0..n-1 and rows as 0..r-1 in current order, keeping which
     * blocks share a row (a row left empty disappears; a row left with one block is a normal row).
     */
    private void compactTopLevel(UUID pageId) {
        compact(blocks.findTopLevel(pageId), null);
    }

    /** Same for a group's children (rows of 1..6). */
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

    /**
     * Spec 081: the clip a BUTTON or FLIP_CARD asks for in its content ({@code audioId}), which must exist
     * in the audio library (404 otherwise); null when none (other block types never carry one — their
     * normalizers drop the key).
     */
    private UUID requireAudio(String type, JsonNode content) {
        if (!BlockAudio.accepts(type)) {
            return null;
        }
        UUID audioId = BlockAudio.idOf(content);
        if (audioId != null) {
            audio.findById(audioId).orElseThrow(LessonAudioNotFoundException::new);
        }
        return audioId;
    }

    /**
     * Spec 098: every clip of a conversation must exist (404 otherwise). They live in its content, without a
     * foreign key, so they are locked until this save commits: a delete waits and then sees the new use.
     * In id order, so two saves can never wait for each other.
     */
    private void requireChatAudio(JsonNode content) {
        ChatContent.audioIds(content).stream().sorted().forEach(id -> {
            if (!audio.lockForUse(id)) {
                throw new LessonAudioNotFoundException();
            }
        });
    }

    /** Stores the block's clip; a clip deleted since {@link #requireAudio} was checked is a 404. */
    private void setAudio(UUID blockId, UUID audioId) {
        try {
            blocks.setAudio(blockId, audioId);
        } catch (DataIntegrityViolationException e) {
            throw new LessonAudioNotFoundException();
        }
    }

    /** A FLIP_CARD's pictures must exist in the library (404 otherwise). */
    private void requireCardImages(FlipCardContent.Normalized card) {
        for (UUID imageId : new UUID[] {card.frontImageId(), card.backImageId()}) {
            if (imageId != null) {
                images.findById(imageId).orElseThrow(LessonImageNotFoundException::new);
            }
        }
    }

    /**
     * Per-type validation + normalization; the only way content reaches the database
     * (FLIP_CARD goes through {@link FlipCardContent#normalize}, which also returns its pictures).
     */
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
        if (TYPE_DRAG_DROP_LINKED.equals(type)) {
            return LinkedDragDropContent.normalize(content);
        }
        if (TYPE_FILL_ANSWER.equals(type)) {
            return FillAnswerContent.normalize(content, allowEmptyAnswers);
        }
        if (TYPE_MULTI_BLANK.equals(type)) {
            return MultiBlankContent.normalize(content, allowEmptyAnswers);
        }
        if (TYPE_MATCHING.equals(type)) {
            return MatchingContent.normalize(content);
        }
        if (TYPE_SORT.equals(type)) {
            return SortContent.normalize(content);
        }
        if (TYPE_FIND_ERRORS.equals(type)) {
            return FindErrorsContent.normalize(content);
        }
        if (TYPE_CHAT.equals(type)) {
            return ChatContent.normalize(content);
        }
        if (TYPE_SCENE.equals(type)) {
            return SceneContent.normalize(content);
        }
        if (TYPE_CLASSIFY.equals(type)) {
            return ClassifyContent.normalize(content);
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
        List<PageBlock> all = blocks.findByPage(pageId);
        Map<UUID, BlockLinks.Link> links = BlockLinks.linkMap(all);
        for (PageBlock b : all) {
            if (b.parentBlockId() == null) {
                top.add(b);
            } else {
                childrenByGroup.computeIfAbsent(b.parentBlockId(), k -> new ArrayList<>()).add(b);
            }
        }
        return top.stream()
                .map(b -> toAdmin(b, isContainer(b.type())
                        ? childrenByGroup.getOrDefault(b.id(), List.of()) : null, links))
                .toList();
    }

    private PageBlockAdminResponse adminOf(PageBlock b) {
        Map<UUID, BlockLinks.Link> links = TYPE_BUTTON.equals(b.type()) || TYPE_TEXT_INPUT.equals(b.type())
                || TYPE_TEXT.equals(b.type()) || TYPE_IMAGE.equals(b.type())
                || TYPE_GROUP.equals(b.type())
                ? BlockLinks.linkMap(blocks.findByPage(b.lessonPageId())) : Map.of();
        return toAdmin(b, isContainer(b.type()) ? blocks.findChildren(b.id()) : null, links);
    }

    /**
     * {@code children} is non-null only for a GROUP (then listed in order); {@code links} maps each
     * linked button to its activity (shown as {@code activityId}).
     */
    private PageBlockAdminResponse toAdmin(PageBlock b, List<PageBlock> children,
                                        Map<UUID, BlockLinks.Link> links) {
        BlockLinks.Link link = links.get(b.id());
        return new PageBlockAdminResponse(b.id(), b.lessonPageId(), b.type(), b.viewContent(),
                b.displayOrder() + 1, b.rowIndex() + 1, b.createdAt(), b.updatedAt(),
                children == null ? null
                        : children.stream().map(c -> toAdmin(c, null, links)).toList(),
                link == null ? null : link.activityId(),
                link == null || link.role() == BlockLinks.Role.ANSWER ? null : link.role().name());
    }
}
