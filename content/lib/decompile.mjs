// Database rows of a page -> lesson file source, so pages edited in the panel can be read and changed here.
import { toMarkup } from "./markup.mjs";

const J = (v) => JSON.stringify(v);
const opts = (o) => { const e = Object.entries(o).filter(([, v]) => v !== undefined && v !== ""); return e.length ? `, { ${e.map(([k, v]) => `${k}: ${J(v)}`).join(", ")} }` : ""; };

/** page = row of lesson_pages with `blocks`; names = {images: Map(id -> name), audio: Map(id -> name)} */
export function pageSource(page, names) {
  const all = page.blocks;
  const linked = new Set();
  const note = (v) => { if (typeof v === "string") linked.add(v); else if (v && typeof v === "object") Object.values(v).forEach(note); };
  all.filter((b) => !["TEXT", "IMAGE", "BUTTON", "TEXT_INPUT", "FLIP_CARD", "GROUP"].includes(b.type)).forEach((b) => note(b.content));

  // Default ids where they are unique and short, else b1, b2…
  const auto = (b) => b.type === "BUTTON" || b.type === "TEXT_INPUT" ? b.content.label : b.type === "IMAGE" ? names.images.get(b.image_id) : b.type === "TEXT" ? toMarkup(b.content) : null;
  const count = new Map();
  all.forEach((b) => { const d = auto(b); if (d) count.set(d, (count.get(d) ?? 0) + 1); });
  const idOf = new Map(), given = new Map();
  let n = 0;
  for (const b of all) if (linked.has(b.id)) {
    const d = auto(b);
    if (d && count.get(d) === 1 && d.length <= 40) idOf.set(b.id, d);
    else { const id = `${b.type === "GROUP" ? "g" : "b"}${++n}`; idOf.set(b.id, id); given.set(b.id, id); }
  }
  const R = (id) => J(idOf.get(id) ?? "?");
  const L = (ids) => `[${ids.map(R).join(", ")}]`;

  const look = (b) => ({ color: b.content.color === "primary" ? undefined : b.content.color, size: b.content.size === "MEDIUM" ? undefined : b.content.size, audio: names.audio.get(b.audio_id), id: given.get(b.id) });
  const act = (fn, b, parts) => `${fn}({ ${[b.content.prompt && `prompt: ${J(b.content.prompt)}`, ...parts, b.content.explanation && `explanation: ${J(b.content.explanation)}`].filter(Boolean).join(", ")} })`;
  const rowsOf = (parent) => { const out = []; for (const b of all.filter((x) => x.parent_block_id === parent).sort((x, y) => x.display_order - y.display_order)) (out[b.row_index] ??= []).push(b); return out.filter(Boolean); };
  const src = (b) => {
    const c = b.content, id = given.get(b.id), audio = names.audio.get(b.audio_id);
    switch (b.type) {
      case "TEXT": { const m = toMarkup(c); return m === null ? `raw(${J(c)}${opts({ audio, id })})` : id || audio ? `text(${J(m)}${opts({ audio, id })})` : J(m); }
      case "IMAGE": return `img(${J(names.images.get(b.image_id))}, ${J(c.alt)}${opts({ caption: c.caption, audio, id })})`;
      case "BUTTON": return `btn(${J(c.label)}${opts(look(b))})`;
      case "TEXT_INPUT": return `box(${J(c.label)}${opts({ audio, id })})`;
      case "FLIP_CARD": {
        const f = c.front.kind === "IMAGE" ? { img: names.images.get(b.front_image_id), alt: c.front.alt } : { icon: c.front.icon };
        if (c.front.label) f.label = c.front.label;
        const k = c.back.kind === "IMAGE" ? { img: names.images.get(b.back_image_id), alt: c.back.alt } : c.back.text;
        return `card(${J(f)}, ${J(k)}${opts(look(b))})`;
      }
      case "GROUP": return `group([${rowsOf(b.id).map((r) => `[${r.map(src).join(", ")}]`).join(", ")}]${opts({ id })})`;
      case "ACTIVITY": return act("question", b, [`answers: ${L(c.answerIds)}`, `correct: ${R(c.correctButtonId)}`, c.soundOnCorrect && "soundOnCorrect: true"]);
      case "FILL_ANSWER": return act("fill", b, [`box: ${R(c.inputId)}`, `answers: ${J(c.answers)}`]);
      case "MULTI_BLANK": return act("blanks", b, [`blanks: [${c.blanks.map((x) => `[${[R(x.inputId), ...x.acceptedAnswers.map(J)].join(", ")}]`).join(", ")}]`]);
      case "DRAG_DROP_LINKED": return act("drag", b, [`items: ${L(c.itemIds)}`, `targets: [${c.targets.map((t) => L([t.id, ...t.acceptedIds])).join(", ")}]`, c.instant && "instant: true"]);
      case "MATCHING": { const extra = c.rightIds.filter((r) => !c.pairs.some((p) => p.rightId === r)); return act("match", b, [`pairs: [${c.pairs.map((p) => L([p.leftId, p.rightId])).join(", ")}]`, extra.length && `extra: ${L(extra)}`]); }
      case "SORT": return act("sort", b, [`items: ${L(c.itemIds)}`, c.arrows && "arrows: true"]);
      case "CLASSIFY": return act("classify", b, [`categories: [${c.categoryIds.map((g) => L([g, ...c.items.filter((i) => i.categoryId === g).map((i) => i.id)])).join(", ")}]`]);
      case "FIND_ERRORS": return act("findErrors", b, [`items: ${L(c.items.map((i) => i.id))}`, `errors: { ${c.items.filter((i) => i.wrong).map((i) => `${R(i.id)}: ${J(i.correction)}`).join(", ")} }`]);
      case "CHAT":
      case "SCENE": return act(b.type === "CHAT" ? "chat" : "scene", b, [c.contact && `contact: ${J(c.contact)}`, c.character && `character: ${J(c.character)}`, `messages: [${c.messages.map((m) => {
        const r = m.reply, f = { ...(m.audioId ? { audio: names.audio.get(m.audioId) ?? m.audioId } : { text: m.text }), ...(r?.kind === "OPTIONS" && { options: r.options, ...(r.correct !== null && { correct: r.options[r.correct] }) }), ...(r?.kind === "TEXT" && { answers: r.answers }) };
        return `{ ${Object.entries(f).map(([k, v]) => `${k}: ${J(v)}`).join(", ")} }`;
      }).join(", ")}]`]);
      default: throw new Error(`unknown block type ${b.type}`);
    }
  };
  const vocab = page.vocabulary.map((w) => `      [${[w.es, w.ro, w.en].map(J).join(", ")}],`);
  return [
    "    {",
    `      id: ${J(page.id)},`,
    `      title: ${J(page.title)},`,
    page.description && `      description: ${J(page.description)},`,
    page.presentation === "SLIDE" && "      slide: true,",
    vocab.length && `      vocab: [\n${vocab.map((v) => "  " + v).join("\n")}\n      ],`,
    "      rows: [",
    ...rowsOf(null).map((r) => { const s = r.map(src), one = `        [${s.join(", ")}],`; return one.length <= 130 ? one : `        [\n${s.map((x) => `          ${x},`).join("\n")}\n        ],`; }),
    "      ],",
    "    },",
  ].filter(Boolean).join("\n");
}
