package com.kuky.backend.lessons.service;

/** Which block types a THEORY lesson page may hold: reading content, plus flip cards (spec 080). */
public final class TheoryBlocks {

    private TheoryBlocks() {}

    /**
     * @param type       the block being created
     * @param parentType the containing block's type, or null at the top level
     */
    public static boolean isAllowed(String type, String parentType) {
        boolean leaf = "TEXT".equals(type) || "IMAGE".equals(type) || "FLIP_CARD".equals(type);
        if (parentType == null) {
            return leaf || "GROUP".equals(type);
        }
        return "GROUP".equals(parentType) && leaf;
    }
}
