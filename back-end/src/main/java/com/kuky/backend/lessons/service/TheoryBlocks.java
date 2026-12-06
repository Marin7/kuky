package com.kuky.backend.lessons.service;

/** Which block types a THEORY lesson page may hold: reading content only. */
public final class TheoryBlocks {

    private TheoryBlocks() {}

    /**
     * @param type       the block being created
     * @param parentType the containing block's type, or null at the top level
     */
    public static boolean isAllowed(String type, String parentType) {
        if (parentType == null) {
            return "TEXT".equals(type) || "IMAGE".equals(type) || "GROUP".equals(type);
        }
        return "GROUP".equals(parentType) && ("TEXT".equals(type) || "IMAGE".equals(type));
    }
}
