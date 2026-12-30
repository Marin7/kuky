// Lesson file page -> database rows, checking every rule of the app. Collects all problems instead of stopping at the first.
import { createHash } from "node:crypto";
import { app } from "./app.mjs";
import { toDoc } from "./markup.mjs";

export const uuid = (...parts) => {
  const h = createHash("sha256").update(parts.join("\u0001")).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const isUuid = (s) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(s ?? "");
export const pageIdOf = (lessonId, page) => page.id ?? uuid(lessonId, page.key);
const ACTIVITIES = new Set(["ACTIVITY", "FILL_ANSWER", "MULTI_BLANK", "DRAG_DROP_LINKED", "MATCHING", "SORT", "CLASSIFY", "FIND_ERRORS", "CHAT", "SCENE"]);
const THEORY = new Set(["TEXT", "IMAGE", "FLIP_CARD", "GROUP"]);
const ITEM = ["BUTTON", "TEXT", "IMAGE"];
const TEXT_WARN = 350; // beginners: keep pages light

/** library = {images: Map(name|id -> id | [ids]), audio: Map(name -> id)} */
export function compilePage(lessonId, page, library, { theory = false } = {}) {
  const errors = [], warnings = [];
  const err = (m) => errors.push(m);
  const clean = (s, max, what) => {
    const t = String(s ?? "").replace(/\p{Cc}/gu, " ").replace(/\s+/g, " ").trim();
    if (t.length > max) err(`${what}: ${t.length} characters, max ${max} ("${t.slice(0, 30)}…")`);
    return t;
  };
  if (!page.id && !page.key) err("needs a key (a short name that never changes)");
  if (page.id && !isUuid(page.id)) err("id is not a UUID; use key for new pages");
  const pageId = pageIdOf(lessonId, page);
  const title = clean(page.title, 100, "title");
  if (!title) err("title is required");

  const find = (kind, name) => {
    const hit = library[kind].get(name);
    if (!hit) err(`unknown ${kind === "images" ? "picture" : "audio clip"} "${name}" (see content/IMAGES.md, or draw it and run: lesson.mjs image ${name})`);
    else if (Array.isArray(hit)) err(`"${name}" is the name of ${hit.length} library files; use one of the ids ${hit.join(", ")}`);
    else return hit;
    return null;
  };

  // 1. Flatten into blocks with ids, rows and positions.
  const out = [], placed = new Map(), byId = new Map(), byDefault = new Map();
  const place = (rows, parent, where, maxRow) => {
    let order = 0;
    (rows ?? []).forEach((row, r) => {
      if (!Array.isArray(row)) return err(`${where} row ${r + 1} must be a list [ … ]`);
      if (row.length < 1 || row.length > maxRow) err(`${where} row ${r + 1} has ${row.length} blocks, allowed 1-${maxRow}`);
      row.forEach((spec, c) => {
        const s = typeof spec === "string" ? { type: "TEXT", markup: spec } : spec;
        if (!s?.type) return err(`${where} row ${r + 1}: not a block`);
        if (placed.has(spec) && typeof spec === "object") return err(`${where} row ${r + 1}: the same block is placed twice`);
        if (parent && (s.type === "GROUP" || ACTIVITIES.has(s.type))) err(`${s.type} cannot go inside a group`);
        if (theory && !THEORY.has(s.type)) err(`${s.type} is not allowed in a theory lesson`);
        const row_ = { id: uuid(pageId, parent?.id ?? "", s.id ?? `${r}.${c}`, s.type), parent: parent?.id ?? null, type: s.type, order: order++, row: r, spec: s, content: {} };
        out.push(row_);
        if (typeof spec === "object") placed.set(spec, row_);
        if (s.id) { if (byId.has(s.id)) err(`id "${s.id}" is used twice`); byId.set(s.id, row_); }
        const d = { BUTTON: s.label, TEXT_INPUT: s.label, IMAGE: s.image, TEXT: s.markup }[s.type];
        if (d) byDefault.set(d, [...(byDefault.get(d) ?? []), row_]);
        if (s.type === "GROUP") {
          const n = (s.rows ?? []).flat().length;
          if (n > app.GROUP_MAX_CHILDREN) err(`group with ${n} blocks, max ${app.GROUP_MAX_CHILDREN}`);
          place(s.rows, row_, "group", app.GROUP_MAX_PER_ROW);
        }
      });
    });
  };
  place(page.rows, null, "page", app.MAX_PER_ROW);
  if (out.length > app.PAGE_BLOCK_MAX) err(`${out.length} blocks, max ${app.PAGE_BLOCK_MAX}`);

  // 2. Leaf contents.
  const look = (s, what) => {
    const color = s.color ?? "primary", size = s.size ?? "MEDIUM";
    const colors = app.BUTTON_COLORS.map((c) => c.id ?? c);
    if (!colors.includes(color)) err(`${what}: color ${color} (use ${colors.join(", ")})`);
    if (!app.BUTTON_SIZES.includes(size)) err(`${what}: size ${size}`);
    return { color, size };
  };
  let chars = 0;
  for (const b of out) {
    const s = b.spec;
    if (s.type === "TEXT") {
      b.content = s.doc ?? toDoc(s.markup ?? "");
      const n = app.visibleLength(b.content);
      if (n < 1 || n > app.TEXT_BLOCK_MAX_LENGTH) err(`text block with ${n} characters`);
      chars += n;
    } else if (s.type === "IMAGE") {
      b.image = find("images", s.image);
      b.content = { alt: clean(s.alt, app.IMAGE_TEXT_MAX_LENGTH, "alt"), caption: clean(s.caption, app.IMAGE_TEXT_MAX_LENGTH, "caption") };
      if (!b.content.alt) warnings.push(`picture "${s.image}" has no alt text`);
    } else if (s.type === "BUTTON") {
      b.content = { label: clean(s.label, app.BUTTON_LABEL_MAX_LENGTH, "button"), ...look(s, `button "${s.label}"`) };
      if (!b.content.label) err("button without label");
    } else if (s.type === "TEXT_INPUT") {
      b.content = { label: clean(s.label, app.TEXT_INPUT_LABEL_MAX_LENGTH, "box label") };
    } else if (s.type === "FLIP_CARD") {
      const f = s.front ?? {}, k = typeof s.back === "string" ? { text: s.back } : (s.back ?? {});
      const alt = (x) => clean(x.alt, app.FLIP_CARD_ALT_MAX_LENGTH, "card alt");
      if (f.img) b.front = find("images", f.img);
      else if (!app.FLIP_CARD_ICONS.includes(f.icon ?? "lightbulb")) err(`card icon ${f.icon} (use ${app.FLIP_CARD_ICONS.join(", ")})`);
      if (k.img) b.back = find("images", k.img);
      else if (!k.text?.trim()) err("card with an empty back");
      const label = clean(f.label, app.FLIP_CARD_LABEL_MAX_LENGTH, "card label");
      b.content = {
        front: f.img ? { kind: "IMAGE", alt: alt(f), label } : { kind: "ICON", icon: f.icon ?? "lightbulb", label },
        back: k.img ? { kind: "IMAGE", alt: alt(k) } : { kind: "TEXT", text: clean(k.text, app.FLIP_CARD_TEXT_MAX_LENGTH, "card back") },
        ...look(s, "card"),
      };
    } else if (!ACTIVITIES.has(s.type) && s.type !== "GROUP") err(`unknown block type ${s.type}`);
    if (s.audio) {
      if (!["BUTTON", "FLIP_CARD", "TEXT", "IMAGE", "TEXT_INPUT"].includes(s.type)) err(`${s.type} cannot have audio`);
      else b.audio = find("audio", s.audio);
    }
  }

  // 3. Activities: resolve links, then ask the app's own rules whether learners would see them.
  const usedBy = new Map();
  const shown = out.map((b) => ({ id: b.id, type: b.type, content: { ...b.content, ...(b.type === "IMAGE" && { imageId: b.image }), ...(b.audio && { audioId: b.audio }) }, parent: b.parent }));
  const tree = shown.filter((b) => !b.parent).map((b) => (b.type === "GROUP" ? { ...b, children: shown.filter((c) => c.parent === b.id) } : b));
  const ids = (...types) => new Set(out.filter((b) => types.includes(b.type)).map((b) => b.id));
  const chatMessage = (m, bad) => {
    const unknown = Object.keys(m).filter((k) => !["text", "audio", "options", "correct", "answers"].includes(k));
    if (unknown.length) bad(`unknown field ${unknown.join(", ")}`);
    const text = clean(m.text, app.CHAT_MESSAGE_MAX_LENGTH, "chat message");
    if (text && m.audio) bad("text or audio, not both");
    if (m.options && m.answers) bad("options or answers, not both");
    let reply = null;
    if (m.options) {
      const options = m.options.map((o) => clean(o, app.CHAT_OPTION_MAX_LENGTH, "chat option")), filled = options.filter(Boolean);
      if (options.length !== app.CHAT_OPTIONS) bad(`needs exactly ${app.CHAT_OPTIONS} options`);
      if (new Set(filled).size < filled.length) bad("two options are equal");
      const right = clean(m.correct, app.CHAT_OPTION_MAX_LENGTH, "correct"), at = right ? options.indexOf(right) : -1;
      if (right && at < 0) bad(`correct "${right}" is not one of the options`);
      reply = { kind: "OPTIONS", options, correct: at < 0 ? null : at };
    } else if (m.answers) {
      const keep = new Map();
      for (const x of [m.answers].flat()) { const t = clean(x, app.CHAT_ANSWER_MAX_LENGTH, "chat answer"); if (t && !keep.has(app.normalizeAnswer(t))) keep.set(app.normalizeAnswer(t), t); }
      if (keep.size > app.CHAT_MAX_ANSWERS) bad(`${keep.size} answers, max ${app.CHAT_MAX_ANSWERS}`);
      reply = { kind: "TEXT", answers: [...keep.values()] };
    }
    if (m.correct && !m.options) bad("correct without options");
    return { text, audioId: m.audio ? find("audio", m.audio) : null, reply };
  };
  for (const a of out.filter((b) => ACTIVITIES.has(b.type))) {
    const s = a.spec, name = `${a.type} "${String(s.prompt ?? "").slice(0, 40)}"`;
    const bad = (m) => err(`${name}: ${m}`);
    const seen = new Set();
    const ref = (r, types, again = false) => {
      const hits = typeof r === "object" ? [placed.get(r)].filter(Boolean) : byId.has(r) ? [byId.get(r)] : (byDefault.get(r) ?? []).filter((b) => types.includes(b.type));
      const label = typeof r === "object" ? (r?.label ?? r?.image ?? "block") : r;
      if (hits.length === 0) return bad(`"${label}" is not on the page`), null;
      if (hits.length > 1) return bad(`"${label}" matches ${hits.length} blocks; give the right one an id`), null;
      const b = hits[0];
      if (!types.includes(b.type)) return bad(`"${label}" is a ${b.type}, needs ${types.join("/")}`), null;
      if (!again) {
        if (seen.has(b.id)) bad(`"${label}" is used twice`);
        else if (usedBy.has(b.id)) bad(`"${label}" already belongs to ${usedBy.get(b.id)}`);
        seen.add(b.id); usedBy.set(b.id, name);
      }
      return b.id;
    };
    const max = (n, limit, what) => n > limit && bad(`${n} ${what}, max ${limit}`);
    const accepted = (list, limit) => {
      const keep = new Map();
      for (const x of [list].flat()) { const t = clean(x, app.MULTI_BLANK_ANSWER_MAX_LENGTH, "answer"); if (t && !keep.has(app.normalizeAnswer(t))) keep.set(app.normalizeAnswer(t), t); }
      if (keep.size < 1) bad("a box without accepted answers");
      max(keep.size, limit, "accepted answers");
      return [...keep.values()];
    };
    const base = { prompt: clean(s.prompt, app.ACTIVITY_PROMPT_MAX_LENGTH, "prompt"), explanation: clean(s.explanation, app.ACTIVITY_EXPLANATION_MAX_LENGTH, "explanation") };
    let c = base, missing = [];
    if (a.type === "ACTIVITY") {
      const answers = (s.answers ?? []).map((r) => ref(r, ["BUTTON", "IMAGE"]));
      max(answers.length, app.ACTIVITY_MAX_ANSWERS, "answers");
      if (answers.length < app.ACTIVITY_MIN_ANSWERS) bad("needs at least 2 answers");
      const correct = s.correct == null ? null : ref(s.correct, ["BUTTON", "IMAGE"], true);
      if (!answers.includes(correct)) bad("correct must be one of the answers");
      c = { ...base, answerIds: answers, correctButtonId: correct, ...(s.soundOnCorrect && { soundOnCorrect: true }) };
    } else if (a.type === "FILL_ANSWER") {
      c = { ...base, inputId: ref(s.box, ["TEXT_INPUT"]), answers: accepted(s.answers ?? [], app.FILL_ANSWER_MAX_ANSWERS) };
      missing = app.fillAnswerMissing(c, ids("TEXT_INPUT"));
    } else if (a.type === "MULTI_BLANK") {
      const list = (s.blanks ?? []).map(([r, ...acc]) => ({ inputId: ref(r, ["TEXT_INPUT"]), acceptedAnswers: accepted(acc, app.MULTI_BLANK_MAX_ACCEPTED) }));
      max(list.length, app.MULTI_BLANK_MAX_BLANKS, "boxes");
      c = { ...base, blanks: list };
      missing = app.multiBlankMissing(c, ids("TEXT_INPUT"));
    } else if (a.type === "DRAG_DROP_LINKED") {
      const items = (s.items ?? []).map((r) => ref(r, ["BUTTON"]));
      const targets = (s.targets ?? []).map(([r, ...acc]) => ({ id: ref(r, ["TEXT_INPUT"]), acceptedIds: acc.map((x) => ref(x, ["BUTTON"], true)) }));
      max(items.length, app.LINKED_DRAG_DROP_MAX_ITEMS, "items"); max(targets.length, app.LINKED_DRAG_DROP_MAX_TARGETS, "targets");
      if (targets.some((t) => t.acceptedIds.some((i) => !items.includes(i)))) bad("a target accepts something that is not in items");
      const only = targets.filter((t) => t.acceptedIds.length === 1).map((t) => t.acceptedIds[0]);
      if (new Set(only).size < only.length) bad("two targets accept only the same item, so it cannot be solved");
      c = { ...base, itemIds: items, targets, ...(s.instant && { instant: true }) };
      missing = app.linkedDragDropMissing(c, ids("BUTTON"), ids("TEXT_INPUT"));
    } else if (a.type === "MATCHING") {
      const pairs = (s.pairs ?? []).map(([l, r]) => ({ leftId: ref(l, ITEM), rightId: ref(r, ITEM) }));
      const rights = [...pairs.map((p) => p.rightId), ...(s.extra ?? []).map((r) => ref(r, ITEM))];
      max(pairs.length, app.MATCHING_MAX_ITEMS, "left items"); max(rights.length, app.MATCHING_MAX_ITEMS, "right items");
      const pos = (id) => out.findIndex((b) => b.id === id);
      c = { ...base, leftIds: pairs.map((p) => p.leftId), rightIds: rights.sort((x, y) => pos(x) - pos(y)), pairs };
      missing = app.matchingMissing(c, ids(...ITEM));
    } else if (a.type === "SORT") {
      c = { ...base, itemIds: (s.items ?? []).map((r) => ref(r, ITEM)), ...(s.arrows && { arrows: true }) };
      max(c.itemIds.length, app.SORT_MAX_ITEMS, "items");
      missing = app.sortMissing(c.itemIds, new Map(shown.map((b) => [b.id, b])));
    } else if (a.type === "CLASSIFY") {
      const cats = (s.categories ?? []).map(([g, ...items]) => ({ id: ref(g, ["GROUP"]), items: items.map((r) => ref(r, ITEM)) }));
      c = { ...base, categoryIds: cats.map((x) => x.id), items: cats.flatMap((x) => x.items.map((id) => ({ id, categoryId: x.id }))) };
      max(cats.length, app.CLASSIFY_MAX_CATEGORIES, "categories"); max(c.items.length, app.CLASSIFY_MAX_ITEMS, "items");
      missing = app.classifyProblems(c, app.flattenBlocks(tree));
    } else if (a.type === "FIND_ERRORS") {
      const wrong = new Map(Object.entries(s.errors ?? {}));
      const items = (s.items ?? []).map((r) => {
        const key = typeof r === "object" ? (r.id ?? r.label ?? r.image ?? r.markup) : r, isWrong = wrong.has(key);
        const correction = isWrong ? clean(wrong.get(key), app.FIND_ERRORS_CORRECTION_MAX_LENGTH, "correction") : "";
        wrong.delete(key);
        return { id: ref(r, ITEM), wrong: isWrong, correction };
      });
      for (const k of wrong.keys()) bad(`errors names "${k}", which is not in items`);
      max(items.length, app.FIND_ERRORS_MAX_ITEMS, "items");
      c = { ...base, items };
      missing = app.findErrorsProblems(items, tree);
    } else if (a.type === "CHAT" || a.type === "SCENE") {
      const isScene = a.type === "SCENE";
      if (isScene && !app.SCENE_CHARACTERS.includes(s.character)) bad(`character must be one of ${app.SCENE_CHARACTERS.join(", ")}`);
      max((s.messages ?? []).length, app.CHAT_MAX_MESSAGES, "messages");
      c = { ...base, ...(isScene ? { character: s.character } : { contact: clean(s.contact, app.CHAT_CONTACT_MAX_LENGTH, "contact") }), messages: (s.messages ?? []).map((m, i) => chatMessage(m ?? {}, (x) => bad(`message ${i + 1}: ${x}`))) };
      // Kept, unlike the others: a chat has nothing on the page that would look broken without it.
      const why = { CONTACT: "no contact", NO_REPLY: "no message expects a reply", EMPTY_MESSAGE: "no text or audio", OPTIONS: "an option is empty", CORRECT: "no correct option", ANSWERS: "no accepted answers" };
      const todo = (isScene ? app.sceneProblems : app.chatProblems)(c).map((p) => (p.message < 0 ? "" : `message ${p.message + 1}: `) + why[p.code]);
      if (todo.length) warnings.push(`${name}: incomplete, learners will not see it: ${todo.join(", ")}`);
    }
    if (missing.length) bad(`incomplete, learners would not see it: ${missing.join(", ")}`);
    a.content = c;
  }

  // 4. Vocabulary.
  const vocabulary = [];
  for (const [es, ro = "", en = ""] of page.vocab ?? []) {
    const w = { es: app.cleanVocabularyText(es), ro: app.cleanVocabularyText(ro), en: app.cleanVocabularyText(en) };
    const problem = app.validateVocabularyWord(w, vocabulary);
    if (problem) err(`vocabulary "${es}": ${problem}`);
    vocabulary.push({ id: uuid(pageId, "voc", w.es), ...w });
  }
  if (vocabulary.length > app.VOCABULARY_MAX_WORDS) err(`${vocabulary.length} vocabulary words, max ${app.VOCABULARY_MAX_WORDS}`);
  if (chars > TEXT_WARN) warnings.push(`${chars} characters of text: a lot for beginners (aim under ${TEXT_WARN})`);
  if (theory && page.slide) err("a theory lesson cannot be a slide");

  return {
    pageId, title, description: clean(page.description, 300, "description"), presentation: page.slide ? "SLIDE" : "FLOW", vocabulary,
    blocks: out, errors, warnings,
  };
}
