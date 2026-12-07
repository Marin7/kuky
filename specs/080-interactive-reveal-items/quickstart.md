# Quickstart: Validating Interactive Flip Cards

## Prerequisites

- Local setup from `CLAUDE.md`: PostgreSQL 18 (`kuky_dev`), Mailpit.
- Back-end: `./gradlew bootRun --args='--spring.profiles.active=local'` in `back-end/` (Flyway applies `V59__flip_card_blocks.sql`).
- Front-end: `npm run dev` in `front-end/` → http://localhost:8080.
- Accounts: the teacher (ADMIN) and one signed-in student; a second browser/profile for the student.
- At least two pictures in the lesson image library (upload via **Añadir imagen** in the builder).

## Automated checks

- `back-end`: `./gradlew build` — compiles and runs unit tests, including `FlipCardContentTest` and the updated `TheoryBlocksTest` / `PageBlockPublicContentTest`. Integration tests (`FlipCardBlockIntegrationTest`, the image-usage case in `LessonImageIntegrationTest`, the publish copy in `PageDraftPublishIntegrationTest`) run in CI.
- `front-end`: `npm run build && npm run lint`.

## Scenarios (browser)

1. **Create and edit (US2)** — Open a regular lesson page in the builder (`/panel/paginas/{pageId}`), click **Añadir tarjeta interactiva**. Expect a card with the lightbulb icon, medium size, and an **Incompleta** marker; the editor opens. Try saving with an empty back → refused with a message. Set label "¿Qué es?", back text (counter stops at 120), colour blue, size small → save; the preview flips on click. Reload the builder → values kept.
2. **Pictures on both sides** — Add a second card; set front to **Imagen** and pick a picture, back to **Imagen** and pick another. Save. Switch the back to text and save → the back picture is gone from the card.
3. **Picture protection** — With the card from step 2 using a picture, open the library and try to delete that picture → 409 message naming "lección › página". Replace its file → the card shows the new file after reload.
4. **Arrangement** — Put three cards side by side in one row, then create a group and move two cards into it side by side. Phone width (375 px): rows stack, no card wider than the screen.
5. **Draft/publish** — As the student, open the lesson: the new cards are not there yet. **Publicar** in the builder, reload as the student → cards visible. **Vista previa** of a later draft edit shows the change and cards flip; nothing is recorded.
6. **Gating (US1)** — As the signed-in student on that page: **Continuar** disabled with "Gira todas las tarjetas para continuar." Turn one card (still disabled), turn it back, turn the others → enabled. With an activity also on the page, the reason mentions both cards and activities; once the cards are turned it mentions only the activities. Press **Continuar** → page completed. Revisit the page → all cards on their front and gated again; the page still shows **Completada**.
7. **Theory lesson** — Create a THEORY lesson; its builder offers **Añadir tarjeta interactiva** (top level and inside groups). Add two cards, publish; as the student, Continuar on the theory page is gated by the cards.
8. **Incomplete card hidden** — Add a card and leave it untouched (empty back), publish → the student does not see it and Continuar is not blocked by it.
9. **Signed out** — Signed out, open the page: cards flip, "Siguiente" works without turning them.
10. **Keyboard and reduced motion** — Tab to a card, press Enter and Space → it turns each time; a screen reader announces the label and pressed state. With OS "reduce motion" on, the card switches sides without animation.
11. **No regressions (SC-004)** — A page without cards looks and behaves as before (layout, navigation, activity gating).
