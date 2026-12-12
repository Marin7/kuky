# Quickstart: Validate Slide Layout for Lesson Pages

## Prerequisites

- PostgreSQL `kuky_dev` and Mailpit running (see CLAUDE.md, "Local dev setup").
- Back end: `cd back-end && ./gradlew bootRun --args='--spring.profiles.active=local'`. Flyway applies `V63__page_presentation.sql`.
- Front end: `cd front-end && npm run dev` (http://localhost:8080).
- The teacher account is signed in (ADMIN). There is one learner account (STUDENT) for the signed-in checks.
- Test content: a regular lesson with three published pages:
  1. **"Cocina"**: an image left and six buttons right in one row, plus an `ACTIVITY` linking two of the buttons, plus three vocabulary words.
  2. **"Arrastrar"**: a `DRAG_DROP_LINKED` activity with four item buttons and two target text boxes, plus a flip card.
  3. **"Larga"**: about ten text blocks, around one and a half slides of content.
- Also one theory lesson.

## Checks

| # | Steps | Expected |
|---|-------|----------|
| 1 | Run `./gradlew build` (CI also runs `PagePresentationIntegrationTest`), then `npm run lint && npm run build` | Both pass |
| 2 | Open "Cocina" in the builder | The **Desplazamiento / Diapositiva** switch shows *Desplazamiento*. There is no slide preview |
| 3 | Switch to **Diapositiva** | It saves without a Guardar click. The status becomes *Cambios sin publicar*. A slide preview appears beside the block list (≥ 1280 px wide) or above it (narrower). The indicator says it fits |
| 4 | Edit a button label in the builder and save | The preview updates without a reload |
| 5 | Signed out, open `/lecciones/{id}` | "Cocina" still scrolls as before, because the change isn't published yet |
| 6 | Click **Publicar**, then reload the learner page at 1366×768 | The page is a 16:9 slide between the title line and the bottom bar. There is no scrollbar (check `document.scrollingElement.scrollHeight <= innerHeight`) |
| 6b | Signed out, open a single-page lesson whose page is a slide at 1366×768 | The bottom bar shows the "sign in to save progress" note; there is no page scrollbar |
| 7 | Resize to 1920×1080 and then 2560×1440 | The slide grows to 1280×720 at most and stays centred, with the outline (signed in) and vocabulary box beside it. At 1920 its width is ≥ 1024 px (SC-008) |
| 7b | Record a Performance trace while resizing a slide page | Re-fit work per frame < 100 ms; the slide never lags visibly behind the resize (SC-003) |
| 8 | Resize to 1024×768 | The slide is still shown. A **Vocabulario (3)** button is in the bottom bar and opens a bottom panel with the flag cards. Escape, the close button and a tap outside all close it. Focus returns to the button |
| 9 | Signed in, answer the activity wrong, then right | Feedback appears inside the slide. If it would overflow, the content shrinks and stays visible. **Continuar** works |
| 10 | Mid-activity (one item placed on "Arrastrar"), shrink the window to 812×375 | The page switches to the scrolling layout. The placed item is still in place. Grow the window again: back to a slide, with the state kept |
| 11 | "Arrastrar" as a slide, at window sizes giving a slide scale of about 0.6, 1.0 and 1.5 (use browser zoom 150 % / 67 %) | The dragged chip follows the pointer at the slide's size and drops on the box under the pointer every time (SC-004) |
| 12 | Open the phone sizes 375×812 and 812×375 | The page is in the scrolling layout and the text is at its normal size (SC-007) |
| 13 | Set "Larga" to Diapositiva in the builder | The indicator warns "al N %" (or gives the stronger warning below 50 %). Publish it. The learner sees all the content smaller, with nothing cut off and no scroll |
| 14 | Click **Vista previa** on a slide page | There is no site header. The slide fits exactly as on the learner page at the same window size. Activities are checked locally |
| 15 | Click **Descartar cambios** after switching a published slide page back to Desplazamiento | The draft is a slide again, and the status is *Publicada* |
| 16 | Open the Páginas dialog | Slide pages show a **Diapositiva** label next to their status badge |
| 17 | Open the theory lesson page in the builder | There is no switch. A `PUT …/presentation {"presentation":"SLIDE"}` call returns 422 `VALIDATION_ERROR` |
| 18 | Turn on OS reduced motion | Resizing re-fits without animation, and flip cards turn without animation |
| 19 | Use the keyboard only on a slide page | The Tab order follows rows left to right, top to bottom. The focus ring is visible on the scaled content |
| 20 | Check any existing scrolling page | It looks and behaves exactly as before (SC-006) |
