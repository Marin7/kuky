package com.kuky.backend.lessons.dto;

import com.kuky.backend.lessons.model.PagePresentation;
import jakarta.validation.constraints.NotNull;

/** The page's new DRAFT presentation (spec 085): {@code FLOW} or {@code SLIDE}. */
public record UpdatePresentationRequest(
        @NotNull(message = "Indica la presentación de la página.") PagePresentation presentation) {}
