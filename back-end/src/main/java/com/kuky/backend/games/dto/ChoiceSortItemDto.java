package com.kuky.backend.games.dto;

import com.kuky.backend.games.model.ChoiceSortItem;

/** One item in the teacher's requests and responses; {@code id} is optional in requests. */
public record ChoiceSortItemDto(String id, String text, String choice, String hint, String note,
                                String serForm, String estarForm) {

    public static ChoiceSortItemDto of(ChoiceSortItem i) {
        return new ChoiceSortItemDto(i.id().toString(), i.text(), i.choice(), i.hint(), i.note(), i.serForm(),
                i.estarForm());
    }
}
