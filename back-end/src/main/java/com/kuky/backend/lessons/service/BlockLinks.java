package com.kuky.backend.lessons.service;

import com.kuky.backend.lessons.model.PageBlock;

import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Which blocks of a page are linked to which activity, across both kinds (spec 074 ACTIVITY answers,
 * spec 075 DRAG_DROP_LINKED items and targets, spec 076 FILL_ANSWER input, MULTI_BLANK blanks, spec 077 MATCHING left/right items, spec 086 SORT items, spec 087 CLASSIFY category groups and items, spec 089 FIND_ERRORS items). A block belongs to at most one activity of any kind.
 * Pure: derived on every request from the activities' content, never stored.
 */
public final class BlockLinks {

    public enum Role { ANSWER, ITEM, TARGET, INPUT, BLANK, LEFT, RIGHT, SORT, CATEGORY, CLASSIFY_ITEM, FIND_ITEM }

    public record Link(UUID activityId, Role role) {}

    private BlockLinks() {}

    /** Linked block id → its activity and role, only for blocks that still exist with the right type. */
    public static Map<UUID, Link> linkMap(Collection<PageBlock> pageBlocks) {
        Map<UUID, Link> map = new HashMap<>();
        for (PageBlock b : pageBlocks) {
            if ("ACTIVITY".equals(b.type())) {
                for (UUID id : ActivityContent.existingAnswers(b.content(), pageBlocks)) {
                    map.putIfAbsent(id, new Link(b.id(), Role.ANSWER));
                }
            } else if ("FILL_ANSWER".equals(b.type())) {
                UUID input = FillAnswerContent.existingInput(b.content(), pageBlocks);
                if (input != null) {
                    map.putIfAbsent(input, new Link(b.id(), Role.INPUT));
                }
            } else if ("MULTI_BLANK".equals(b.type())) {
                for (UUID id : MultiBlankContent.existingInputIds(b.content(), pageBlocks)) {
                    map.putIfAbsent(id, new Link(b.id(), Role.BLANK));
                }
            } else if ("MATCHING".equals(b.type())) {
                for (UUID id : MatchingContent.existingLeft(b.content(), pageBlocks)) {
                    map.putIfAbsent(id, new Link(b.id(), Role.LEFT));
                }
                for (UUID id : MatchingContent.existingRight(b.content(), pageBlocks)) {
                    map.putIfAbsent(id, new Link(b.id(), Role.RIGHT));
                }
            } else if ("SORT".equals(b.type())) {
                for (UUID id : SortContent.existingItems(b.content(), pageBlocks)) {
                    map.putIfAbsent(id, new Link(b.id(), Role.SORT));
                }
            } else if ("FIND_ERRORS".equals(b.type())) {
                for (UUID id : FindErrorsContent.existingItems(b.content(), pageBlocks)) {
                    map.putIfAbsent(id, new Link(b.id(), Role.FIND_ITEM));
                }
            } else if ("CLASSIFY".equals(b.type())) {
                for (UUID id : ClassifyContent.existingCategories(b.content(), pageBlocks)) {
                    map.putIfAbsent(id, new Link(b.id(), Role.CATEGORY));
                }
                for (UUID id : ClassifyContent.existingItems(b.content(), pageBlocks)) {
                    map.putIfAbsent(id, new Link(b.id(), Role.CLASSIFY_ITEM));
                }
            } else if ("DRAG_DROP_LINKED".equals(b.type())) {
                for (UUID id : LinkedDragDropContent.existingItems(b.content(), pageBlocks)) {
                    map.putIfAbsent(id, new Link(b.id(), Role.ITEM));
                }
                for (UUID id : LinkedDragDropContent.existingTargets(b.content(), pageBlocks)) {
                    map.putIfAbsent(id, new Link(b.id(), Role.TARGET));
                }
            }
        }
        return map;
    }
}
