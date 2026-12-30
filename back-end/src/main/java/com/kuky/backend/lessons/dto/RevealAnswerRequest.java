package com.kuky.backend.lessons.dto;

/** Only a CHAT or a SCENE needs a body: {@code step}, the message whose written reply is asked for (spec 098). */
public record RevealAnswerRequest(Integer step) {}
