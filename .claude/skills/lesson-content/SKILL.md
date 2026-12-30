---
name: lesson-content
description: Write or change lesson content for the Spanish courses (A1 lessons, lesson pages, activities, vocabulary, illustrations). Use whenever the user asks to create, build, extend or edit a lesson, a page of a lesson, or an activity inside one ("let's do lesson 3", "add a drag and drop to page 4"). Not for changing the app's code.
---

# Lesson content

Content is written as small files in `content/` and saved to the local database as **drafts**. Everything needed is on this page: do not read the application code, the database or `.claude/rules/`, and do not write generator scripts or SQL.

## Steps

1. Read `content/a1/TRACKER.md` (what exists, vocabulary already taught, notes). Read `content/IMAGES.md` only if you need pictures.
2. New lesson: `node content/lesson.mjs new a1.1.3` creates the file. If it says the lesson does not exist and it is the next one of the unit, create the lesson row yourself (one INSERT into `lessons`: unit_id, title, description, kind REGULAR, next display_order); do not ask the user to do it in the panel. Existing pages: `node content/lesson.mjs show a1.1.1 4` prints one page; to change it, edit the lesson's file in `content/a1/` (`pull a1.1.1` first if there is none).
3. Write the pages. For a whole new lesson, first give the user a one-line-per-page outline and continue unless they want to choose.
4. `node content/lesson.mjs apply content/a1/<file>` checks everything and saves drafts (`check` only checks). Fix what it reports; its messages are complete, so there is no need to verify in the database or the browser. Open a preview only for an unusual layout or when asked.
5. Give the user the preview links it prints. They review and press **Publicar** themselves; never publish.

Change one page with `--page <key or number>`. If `apply` says a page was **edited in the panel**, the user changed it by hand: run `show` for that page, bring those edits into the file, and only then use `--force`. The tool never deletes or reorders pages; the user does that in the panel.

## What the user wants

- **Learners**: Romanian beginners who may know no Spanish at all. **Very little text**, many pictures, lots of doing.
- **Spanish only** on the page (simple words, short sentences). Translations go in the page vocabulary (`vocab`, Romanian + English), not in the text.
- **Theme**: travelling (the site is "Destino Español"). Use places in Spain when it fits naturally.
- **Cast**: Paula (the teacher, 31, from Romania, lives in Bucharest, long dark hair, blue shirt), Martin (32, from Romania, informático, green hoodie, no glasses), Chica (grey cat, 6). Do not invent other recurring characters.
- A lesson = 1-2 short presentation pages, then activity pages that practise exactly that, one idea per page, easy to harder, with varied activity types. Only use words already taught (tracker) or introduced in this lesson.
- Pictures must make the answer guessable; when a picture would give it away, use one without the phrase (`…-q` pictures).
- Explanations after an answer: one friendly sentence saying why. Audio is added by the user later.
- Call the letter Y **«i griega»** (not «ye»).
- Titles are short; `description` is the instruction in simple Spanish, or empty.

## File format

```js
import { img, btn, box, group, choice, match } from "../lib/blocks.mjs";
export default { lesson: "<uuid, filled in by new>", pages: [
  {
    key: "me-llamo",              // short name that never changes (pages pulled from the panel have id instead)
    title: "¿Cómo te llamas?", description: "Elige la respuesta.",
    slide: true,                  // optional: 16:9 slide; only for pages whose content is short
    vocab: [["llamarse", "a se numi", "to be called"]],   // ≤ 20, texts ≤ 60
    rows: [                       // each row: 1-6 blocks side by side
      [img("pregunta-llamas", "Paula con su etiqueta")],
      ["### Hola\nMe llamo **Paula**."],                  // a string is a text block
      ...choice("¿Cómo te llamas?", ["*Me llamo Ana.", "Tengo 20 años."], "«Me llamo…» dice tu nombre."),
    ],
  },
] };
```

Text: one paragraph per line; `## `, `### `, `- `, `1. `, `**bold**`, `*italic*`, `[link](https://…)`.

| Block | Notes |
|---|---|
| `img(name, alt, {caption, audio, id})` | alt in Spanish, ≤ 200 |
| `btn(label, {color, size, audio, id})` | label ≤ 40; colors primary, or a hue (red orange amber yellow lime green turquoise sky blue violet pink coral slate) alone or with -pale -faded -bright -dark (bare orange amber yellow lime turquoise sky coral are already the bright tone, the other bare hues the dark one: no suffix for that tone); size SMALL MEDIUM LARGE |
| `box(label, {audio, id})` | text box; label ≤ 100 |
| `text("markup", {audio, id})` | a text that needs a clip or an id; otherwise a plain string |
| `group([[…row], […row]], {id})` | framed; ≤ 10 blocks, no groups or activities inside |
| `card({icon \| img, alt, label}, "back text" \| {img, alt}, {color, size, audio})` | flip card; back ≤ 120, label ≤ 60; icons info lightbulb question book star eye message search sparkles puzzle |

`audio` is the name of a clip in the audio library. Texts, pictures, boxes and the buttons of an activity then show a sound icon that only plays the clip; other buttons play it when clicked, cards when turned to the back.

Activities go in their own row and **link blocks placed elsewhere on the page**, by button label, box label, picture name, or an explicit `id` when that is not unique (empty boxes always need one). A block belongs to one activity. All accept `prompt` and `explanation` (≤ 300).

| Activity | Use |
|---|---|
| `...choice(prompt, ["*right", "wrong"], explanation)` | question with its buttons, as two rows (also true/false) |
| `question({answers: [2-4 buttons or pictures], correct, soundOnCorrect: true})` | same, with blocks you place yourself. Optional `soundOnCorrect`: the answers' `audio` has no icon and only the right one plays, when chosen |
| `fill({box, answers: [1-5]})` | type one answer; case is ignored, accents count |
| `blanks({blanks: [[box, "accepted", "also"], …]})` | several boxes checked together, ≤ 10 |
| `drag({items: [buttons], targets: [[box, item, …]], instant: true})` | drag buttons onto boxes; each item used once, extra items are distractors. Optional `instant`: each item is checked when placed, no Comprobar; the `audio` of a button then has no icon and plays when it is placed right |
| `match({pairs: [[left, right], …], extra: [right]})` | 2-10 pairs of buttons/pictures/texts; place the right side shuffled |
| `sort({items: [in correct order], arrows: true})` | 2-10; shown shuffled in the places where you put them. Optional `arrows`: each item also has arrows to move it (good for 2-4 items; too crowded for a row of words) |
| `classify({categories: [[groupId, item, …], …]})` | a category is a `group` with its name as first text; items outside the groups, ≤ 10 |
| `findErrors({items: […], errors: {item: "correction"}})` | usually one button per word of a sentence |
| `chat({contact: "Lucía", messages: [{text: "¿Cómo te llamas?", options: [3], correct: "Me llamo Ana"}, {audio: "clip", answers: ["Soy de Rumanía"]}, {text: "¡Hasta luego!"}]})` | phone chat, for dialogues and everyday phrases; links no blocks. ≤ 10 messages, each `text` (≤ 300) or `audio`, then 3 `options` with `correct`, 1-5 typed `answers` (case is ignored, accents and punctuation count; one ending in `…` accepts anything that starts so: `["Me llamo Ana", "Me llamo…"]`, and one ending in `{país}` any country name in Spanish: `["Soy de Rumanía", "Soy de {país}"]`; full example first because Mostrar respuesta shows it), or neither when no reply is expected |
| `scene({character: "Paula", messages: […]})` | face-to-face conversation with `Paula`, `Martin` or `Chica`; same `messages` as `chat`, one line on screen at a time. For spoken situations (meeting someone, a shop); use `chat` for written ones |

Good layouts: picture + box or buttons in a `group`, 3-4 groups per row, the activity in the last row (or first, when its prompt must be read first); the word bank of a drag in one `group` of buttons. Rows stack on phones.

Worked examples of every common layout: `content/a1/u01-l01-saludar-presentarse-y-despedirse.mjs` (read one page of it with `show`, not the whole file).

## Pictures

Reuse the library first. To draw a new one, add a scene to `content/art/scenes/<course>-u<unit>.mjs` (`"name": \`svg\``, 480×360) using `content/art/kit.mjs`: read only its header comment. It has Paula, Martin, Chica, speech bubbles, a kitchen, a classroom, houses, pins and more. `node content/lesson.mjs draw <names>` makes one sheet to look at; `image <names>` adds them to the library (`--replace` changes a picture on every page that uses it, published ones included: ask first).

## Moving to production

Only when the user asks: `node content/lesson.mjs export a1.1.1 a1.2` (lessons or whole units) writes one SQL file; the user loads it. Steps and rules are in `content/README.md`. Never load it into production yourself.

## Afterwards

`apply` refreshes the tracker. Add a line under its **Notes** only for something a later lesson must know, and add lasting preferences the user states to "What the user wants" above.
