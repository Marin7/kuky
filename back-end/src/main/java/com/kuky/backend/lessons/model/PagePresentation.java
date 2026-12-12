package com.kuky.backend.lessons.model;

/**
 * How a lesson page is presented to learners (spec 085): {@link #FLOW} is the scrolling page (the
 * default), {@link #SLIDE} a fixed 16:9 slide scaled to fit the screen. Deliberately not called
 * "layout", which means the arrangement of blocks in rows and groups ({@code PageLayout}, spec 065).
 */
public enum PagePresentation {
    FLOW,
    SLIDE
}
