// The lesson format. A page's `rows` is a list of rows; a row is a list of 1-6 blocks.
// A plain string is a TEXT block (markup in markup.mjs). Activities refer to other blocks by id; the default id of a block is
// its button label / box label / picture name / text, so an explicit `id` is only needed when two blocks would share it.
const b = (type, spec, { id, ...o } = {}) => ({ type, id, ...spec, ...o });

/** A picture of the library, by name without extension. */
export const img = (image, alt = "", o) => b("IMAGE", { image, alt }, o); // o: caption, audio (library name), id
/** o: color (primary blue green amber red slate), size (SMALL MEDIUM LARGE), audio (library name), id */
export const btn = (label, o) => b("BUTTON", { label }, o);
/** A one-line text box; the label is shown above it. o: audio, id */
export const box = (label = "", o) => b("TEXT_INPUT", { label }, o);
/** A framed group: up to 10 blocks, rows of up to 6. Groups never nest. */
export const group = (rows, o) => b("GROUP", { rows }, o);
/** Flip card. front: {icon} or {img, alt}, plus label. back: text, or {img, alt}. o: color, size, audio, id */
export const card = (front, back, o) => b("FLIP_CARD", { front, back }, o);
/** A text block that needs an id or a clip. o: audio, id */
export const text = (markup, o) => b("TEXT", { markup }, o);
/** A text block given as a ready document (written by `pull` when the markup cannot express it). */
export const raw = (doc, o) => b("TEXT", { doc }, o);

// Activities (top level only). All take prompt and explanation (≤ 300 each, both optional).
/** {answers: [btn/img ×2-4], correct} */
export const question = (s) => b("ACTIVITY", s);
/** {box, answers: [accepted ×1-5]} */
export const fill = (s) => b("FILL_ANSWER", s);
/** {blanks: [[box, "accepted", "also accepted"], …]} up to 10 */
export const blanks = (s) => b("MULTI_BLANK", s);
/** {items: [btn ×2-10], targets: [[box, item, …accepted items], …]}; unused items are distractors */
export const drag = (s) => b("DRAG_DROP_LINKED", s);
/** {pairs: [[left, right], …2-10], extra: [right distractors]}; btn, img or text. Place the right ones shuffled. */
export const match = (s) => b("MATCHING", s);
/** {items: [btn/img/text ×2-10 IN THE CORRECT ORDER]}; learners see them shuffled */
export const sort = (s) => b("SORT", s);
/** {categories: [[group, item, …], …2-6]}; at most 10 items, placed outside the category groups */
export const classify = (s) => b("CLASSIFY", s);
/** {items: [btn/img/text ×2-20], errors: {item: "correction" | ""}}; at least one right item */
export const findErrors = (s) => b("FIND_ERRORS", s);
/** {contact, messages: [{text | audio (library name), options: [3], correct: "its text" | answers: [accepted ×1-5] | neither}, …1-10]}.
 *  A phone chat: the learner answers each message. It has no other blocks. Accents and punctuation of `answers` count. */
export const chat = (s) => b("CHAT", s);
export const scene = (s) => b("SCENE", s);

/** Shortcut: two rows, the question and its buttons. Mark the right one with "*": ...choice("¿…?", ["*Hola", "Adiós"], "why") */
export function choice(prompt, labels, explanation = "", o = {}) {
  const buttons = labels.map((l) => btn(l.replace(/^\*/, ""), { color: "blue", ...o }));
  const right = labels.flatMap((l, i) => (l.startsWith("*") ? [i] : []));
  if (right.length !== 1) throw new Error(`choice("${prompt}"): mark exactly one label with *`);
  return [[question({ prompt, answers: buttons, correct: buttons[right[0]], explanation })], buttons];
}
