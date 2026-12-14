package com.kuky.backend.games.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.List;

/**
 * One letter after judging. {@code word} only on a WRONG letter while playing, and on every
 * letter once finished; {@code given} only once finished, on answered letters (FR-013);
 * {@code alternatives} (other accepted answers) only once finished, on letters that have some;
 * {@code close} ({@code TYPO} | {@code PLURAL}) and {@code closeTo} (the accepted word it was
 * close to) on a RIGHT letter whose answer was only close — as soon as it is answered.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record WheelLetterStateDto(String letter, String state, String word, String given,
                                  List<String> alternatives, String close, String closeTo) {
}
