---
paths:
  - "back-end/src/main/java/**/*{Controller,Exception,ExceptionHandler}.java"
---

# API error responses

- **Error responses**: `{"error":"ERROR_CODE","message":"..."}` — codes in `contracts/api.md`, mapped in `GlobalExceptionHandler`. Note `IllegalArgumentException` → `VALIDATION_ERROR` with **422**, while bean-validation failures on a request body → `VALIDATION_ERROR` with **400**; a malformed or unreadable JSON body (`HttpMessageNotReadableException`, e.g. an unknown enum value) → `VALIDATION_ERROR` with **400** too (since spec 085; before, Spring's default error body).  An invalid activity-import document (spec 090) → `ACTIVITY_IMPORT_INVALID` with **422** and an extra `problems: [{path, message}]` array. Games (spec 091): `GUESS_WORD_NOT_FOUND` **404**, `DUPLICATE_GUESS_WORD` **409**, `GUESS_WORD_CHANGED` **409** (the word was edited after the round started); spec 092: `LETTER_WHEEL_NOT_FOUND` **404**, `LETTER_WHEEL_CHANGED` **409** (the wheel was edited after the game started); specs 093/094: `CHOICE_SORT_SET_NOT_FOUND` **404**, `CHOICE_SORT_SET_CHANGED` **409** (the set was edited after the round started); spec 095: `ODD_ONE_OUT_SET_NOT_FOUND` **404**, `ODD_ONE_OUT_SET_CHANGED` **409** (the set was edited after the round started).
