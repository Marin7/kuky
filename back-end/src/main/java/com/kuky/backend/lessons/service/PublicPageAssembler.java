package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.kuky.backend.lessons.dto.PageBlockResponse;
import com.kuky.backend.lessons.model.PageBlock;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Turns page blocks into the page shape visitors get: top-level blocks with their group children,
 * activities nobody can play yet left out, and every block linked to a playable activity tagged with
 * the activity's id and its role (a classify activity's category GROUPs too, spec 087). Shared by the public lesson (published blocks, public content) and
 * the teacher's draft preview (spec 079: draft blocks, admin content), so the two cannot drift.
 */
final class PublicPageAssembler {

    private PublicPageAssembler() {
    }

    /**
     * Top-level blocks per page id, in order.
     *
     * @param all          every block of the pages, as {@code PageBlockRepository.findByLesson/findByPage}
     *                     return them (each page's top-level blocks first, then the children of its groups)
     * @param adminContent false: public content only (answers never leave the server); true (draft preview):
     *                     full content, plus the derived lists the public view adds ({@code targetIds},
     *                     {@code blankIds}, {@code leftIds}/{@code rightIds}, {@code slotIds}, {@code errorCount}/{@code itemIds}, a chat's {@code opening}) so the activity views work
     *                     while checking locally
     */
    static Map<UUID, List<PageBlockResponse>> blocksByPage(List<PageBlock> all, boolean adminContent) {
        // Buttons that are answers of a PLAYABLE activity carry its id (spec 074); the correct one is never named.
        // Spec 075: blocks linked to a PLAYABLE linked drag-and-drop activity carry its id and their role
        // (item or target); the page order of the targets goes out as `targetIds`, never the accepted items.
        Map<UUID, UUID> activityOfButton = new HashMap<>();
        Map<UUID, String> roleOf = new HashMap<>();
        Map<UUID, JsonNode> linkedPublic = new HashMap<>();
        Set<UUID> hiddenActivities = new HashSet<>();
        // Spec 086: for a playable SORT, the block SHOWN in the place of each linked block (shuffled per
        // request, never the correct arrangement) — the original placement would give the answer away.
        Map<UUID, UUID> shownAt = new HashMap<>();
        Map<UUID, PageBlock> byId = new HashMap<>();
        for (PageBlock b : all) {
            byId.put(b.id(), b);
        }
        for (PageBlock b : all) {
            if ("ACTIVITY".equals(b.type())) {
                List<UUID> answers = ActivityContent.existingAnswers(b.content(), all);
                if (ActivityContent.isPlayable(b.content(), answers)) {
                    answers.forEach(a -> activityOfButton.putIfAbsent(a, b.id()));
                } else {
                    hiddenActivities.add(b.id());
                }
            } else if ("FILL_ANSWER".equals(b.type())) {
                UUID input = FillAnswerContent.existingInput(b.content(), all);
                if (input != null && FillAnswerContent.isPlayable(b.content(), all)) {
                    activityOfButton.putIfAbsent(input, b.id());
                    roleOf.putIfAbsent(input, "INPUT");
                } else {
                    hiddenActivities.add(b.id());
                }
            } else if ("MULTI_BLANK".equals(b.type())) {
                List<PageBlock> samePage = samePage(all, b);
                if (MultiBlankContent.isPlayable(b.content(), samePage)) {
                    MultiBlankContent.existingInputIds(b.content(), samePage).forEach(i -> {
                        activityOfButton.putIfAbsent(i, b.id());
                        roleOf.putIfAbsent(i, "BLANK");
                    });
                    linkedPublic.put(b.id(), MultiBlankContent.publicView(b.content(), samePage));
                } else {
                    hiddenActivities.add(b.id());
                }
            } else if ("MATCHING".equals(b.type())) {
                List<PageBlock> samePage = samePage(all, b);
                if (MatchingContent.isPlayable(b.content(), samePage)) {
                    MatchingContent.existingLeft(b.content(), samePage).forEach(i -> {
                        activityOfButton.putIfAbsent(i, b.id());
                        roleOf.putIfAbsent(i, "LEFT");
                    });
                    MatchingContent.existingRight(b.content(), samePage).forEach(i -> {
                        activityOfButton.putIfAbsent(i, b.id());
                        roleOf.putIfAbsent(i, "RIGHT");
                    });
                    linkedPublic.put(b.id(), MatchingContent.publicView(b.content(), samePage));
                } else {
                    hiddenActivities.add(b.id());
                }
            } else if ("SORT".equals(b.type())) {
                List<PageBlock> samePage = samePage(all, b);
                if (SortContent.isPlayable(b.content(), samePage)) {
                    List<UUID> slots = SortContent.slotOrder(b.content(), samePage);
                    List<UUID> shown = SortContent.shuffle(b.content(), samePage, ThreadLocalRandom.current());
                    for (int k = 0; k < slots.size(); k++) {
                        shownAt.put(slots.get(k), shown.get(k));
                        activityOfButton.putIfAbsent(shown.get(k), b.id());
                        roleOf.putIfAbsent(shown.get(k), "SORT");
                    }
                    linkedPublic.put(b.id(), SortContent.publicView(b.content(), shown));
                } else {
                    hiddenActivities.add(b.id());
                }
            } else if ("FIND_ERRORS".equals(b.type())) {
                // Spec 089: items stay in place, tagged; which ones are wrong never leaves (only the count).
                List<PageBlock> samePage = samePage(all, b);
                if (FindErrorsContent.isPlayable(b.content(), samePage)) {
                    FindErrorsContent.existingItems(b.content(), samePage).forEach(i -> {
                        activityOfButton.putIfAbsent(i, b.id());
                        roleOf.putIfAbsent(i, "FIND_ITEM");
                    });
                    linkedPublic.put(b.id(), FindErrorsContent.publicView(b.content(), samePage));
                } else {
                    hiddenActivities.add(b.id());
                }
            } else if ("CHAT".equals(b.type())) {
                // Spec 098: only the messages up to the first reply leave; the rest comes with each right one.
                if (ChatContent.isPlayable(b.content())) {
                    linkedPublic.put(b.id(), ChatContent.publicView(b.viewContent()));
                } else {
                    hiddenActivities.add(b.id());
                }
            } else if ("SCENE".equals(b.type())) {
                // Spec 099: like a chat.
                if (SceneContent.isPlayable(b.content())) {
                    linkedPublic.put(b.id(), SceneContent.publicView(b.viewContent()));
                } else {
                    hiddenActivities.add(b.id());
                }
            } else if ("CLASSIFY".equals(b.type())) {
                // Spec 087: category groups and items are tagged with their role; the assignments never leave.
                List<PageBlock> samePage = samePage(all, b);
                if (ClassifyContent.isPlayable(b.content(), samePage)) {
                    ClassifyContent.existingCategories(b.content(), samePage).forEach(g -> {
                        activityOfButton.putIfAbsent(g, b.id());
                        roleOf.putIfAbsent(g, "CATEGORY");
                    });
                    ClassifyContent.existingItems(b.content(), samePage).forEach(i -> {
                        activityOfButton.putIfAbsent(i, b.id());
                        roleOf.putIfAbsent(i, "CLASSIFY_ITEM");
                    });
                    linkedPublic.put(b.id(), ClassifyContent.publicView(b.content(), samePage));
                } else {
                    hiddenActivities.add(b.id());
                }
            } else if ("DRAG_DROP_LINKED".equals(b.type())) {
                List<PageBlock> samePage = samePage(all, b);
                if (LinkedDragDropContent.isPlayable(b.content(), samePage)) {
                    LinkedDragDropContent.existingItems(b.content(), samePage).forEach(i -> {
                        activityOfButton.putIfAbsent(i, b.id());
                        roleOf.putIfAbsent(i, "ITEM");
                    });
                    LinkedDragDropContent.existingTargets(b.content(), samePage).forEach(t -> {
                        activityOfButton.putIfAbsent(t, b.id());
                        roleOf.putIfAbsent(t, "TARGET");
                    });
                    linkedPublic.put(b.id(), LinkedDragDropContent.publicView(b.content(), samePage));
                } else {
                    hiddenActivities.add(b.id());
                }
            } else if ("FLIP_CARD".equals(b.type()) && !FlipCardContent.isComplete(b)) {
                // Spec 080: a card with nothing on its back yet is not shown (nor does it gate Continuar).
                hiddenActivities.add(b.id());
            }
        }
        Map<UUID, List<PageBlockResponse>> childrenByGroup = new HashMap<>();
        for (PageBlock b : all) {
            if (b.parentBlockId() != null && !hiddenActivities.contains(b.id())) {
                PageBlock s = byId.get(shownAt.getOrDefault(b.id(), b.id()));
                childrenByGroup.computeIfAbsent(b.parentBlockId(), k -> new ArrayList<>())
                        .add(new PageBlockResponse(s.id(), s.type(), content(s, null, adminContent),
                                b.rowIndex() + 1, null, activityOfButton.get(s.id()), roleOf.get(s.id())));
            }
        }
        Map<UUID, List<PageBlockResponse>> blocksByPage = new HashMap<>();
        for (PageBlock b : all) {
            if (b.parentBlockId() == null) {
                // An activity visitors cannot play yet (under 2 answers, or none marked correct) is hidden,
                // and so is an incomplete flip card.
                if (hiddenActivities.contains(b.id())) {
                    continue;
                }
                List<PageBlockResponse> children = "GROUP".equals(b.type())
                        ? childrenByGroup.getOrDefault(b.id(), List.of()) : null;
                // A sort item's place shows whichever item was shuffled into it (same row, its own content).
                PageBlock s = byId.get(shownAt.getOrDefault(b.id(), b.id()));
                blocksByPage.computeIfAbsent(b.lessonPageId(), k -> new ArrayList<>())
                        .add(new PageBlockResponse(s.id(), s.type(),
                                content(s, linkedPublic.get(s.id()), adminContent),
                                b.rowIndex() + 1, children, activityOfButton.get(s.id()),
                                roleOf.get(s.id())));
            }
        }
        return blocksByPage;
    }

    /** Public: the derived public view when there is one, else the public content. Admin: full content + derived lists. */
    private static JsonNode content(PageBlock b, JsonNode derived, boolean adminContent) {
        if (!adminContent) {
            return derived != null ? derived : b.publicContent();
        }
        JsonNode full = b.viewContent();
        if (derived == null || !full.isObject()) {
            return full;
        }
        ObjectNode merged = ((ObjectNode) full).deepCopy();
        merged.setAll((ObjectNode) derived);
        return merged;
    }

    private static List<PageBlock> samePage(List<PageBlock> all, PageBlock b) {
        return all.stream().filter(o -> o.lessonPageId().equals(b.lessonPageId())).toList();
    }
}
