// A1 · muy / mucho, a mí también / a mí tampoco (a1.3.9).
// mucho-<thing> = a lot of one thing, no words; acuerdo-<tambien|tampoco|si|no> = Paula says a sentence, Martin answers (words in both bubbles),
// acuerdo-<x>-q = Martin says the sentence and Paula's bubble has "…"; the heart under each one shows the taste. charla-cafe = both at a café table, no words.
// Tastes: both like coffee, neither likes ice cream; cheese only Martin, the beach only Paula.
import { paula, martin, bubble } from "../kit.mjs";
import { THINGS, suitcase } from "./a1-u01.mjs";
import { T } from "./a1-u01-l13.mjs";

const WHO = { paula, martin };
const at = (x, y, s, g) => `<g transform="translate(${x} ${y}) scale(${s})">${g}</g>`;
const bg = (c) => `<rect width="480" height="360" fill="${c}"/>`;
const floor = (wall, ground) => `${bg(wall)}<rect y="262" width="480" height="98" fill="${ground}"/><rect y="257" width="480" height="7" fill="#fff"/>`;
const heart = (x, y, s, no) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 24 C-46 -6 -26 -36 0 -14 C26 -36 46 -6 0 24 Z" fill="${no ? "#8f98a3" : "#e2483a"}" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>${no ? `<path d="M-26 -26 L26 24 M26 -26 L-26 24" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M-26 -26 L26 24 M26 -26 L-26 24" stroke="#c22a20" stroke-width="5" stroke-linecap="round"/>` : ""}</g>`;
const many = (color, g, s) => bg(color) + [[90, 82], [240, 74], [390, 82], [90, 192], [240, 184], [390, 192], [90, 300], [240, 294], [390, 300]].map(([x, y]) => at(x, y, s, g)).join("");
const note = `<g fill="#7d4b8c"><ellipse cx="-34" cy="34" rx="17" ry="12" transform="rotate(-20 -34 34)"/><ellipse cx="30" cy="24" rx="17" ry="12" transform="rotate(-20 30 24)"/><path d="M-24 30 V-44 L46 -56 V20 H39 V-32 L-17 -22 V30 Z"/></g>`;

const width = (t, size) => t.length * size * 0.53 + 40;
const talk = (first, thing, sentence, answer, likes) => {
  const second = first === "paula" ? "martin" : "paula", w1 = width(sentence, 25), w2 = width(answer, 25);
  return floor("#e4f0f7", "#c3d3dc") + WHO[first](96, 216, 0.76) + WHO[second](384, 216, 0.76) + `<circle cx="240" cy="246" r="62" fill="#fff"/>` + at(240, 246, 0.78, T[thing])
    + heart(96, 326, 0.95, !likes[0]) + heart(384, 326, 0.95, !likes[1])
    + bubble(10, 10, w1, sentence, 25, "left", { x: 116, y: 154 }) + bubble(470 - w2, 76, w2, answer, 25, "right", { x: 372, y: 158 });
};
const CASES = {
  tambien: ["cafe", "Me gusta el café.", "A mí también.", [true, true], "cafe", "Me gusta el café.", [true, true]],
  tampoco: ["helado", "No me gusta el helado.", "A mí tampoco.", [false, false], "helado", "No me gusta el helado.", [false, false]],
  si: ["queso", "No me gusta el queso.", "A mí sí.", [false, true], "playa", "No me gusta la playa.", [false, true]],
  no: ["playa", "Me gusta la playa.", "A mí no.", [true, false], "queso", "Me gusta el queso.", [true, false]],
};

export default {
  "mucho-queso": many("#e8f1fa", T.queso, 0.95),
  "mucho-cafe": many("#e6f1dd", T.cafe, 0.86),
  "mucho-helado": many("#dff1f5", T.helado, 0.72),
  "mucha-paella": many("#fdeedd", T.paella, 0.92),
  "mucha-musica": many("#f6e6f0", note, 0.95),
  "muchos-gatos": many("#fdf3d8", T.gatos, 0.92),
  "muchos-libros": many("#fdeedd", THINGS.libro[1], 0.82),
  "muchas-naranjas": many("#e4f0f7", T.naranjas, 0.88),
  "muchas-maletas": bg("#e8efdc") + [[90, 100], [240, 92], [390, 100], [90, 212], [240, 204], [390, 212], [90, 322], [240, 316], [390, 322]].map(([x, y], i) => suitcase(x, y, 1.75, ["#c9483a", "#3b78c2", "#e09a2f", "#3f9b5a", "#7d4b8c"][i % 5])).join(""),
  ...Object.fromEntries(Object.entries(CASES).flatMap(([k, [t, s, a, l, t2, s2, l2]]) => [[`acuerdo-${k}`, talk("paula", t, s, a, l)], [`acuerdo-${k}-q`, talk("martin", t2, s2, "…", l2)]])),
  "charla-cafe": `${floor("#f6e3cc", "#c9a27c")}<rect x="150" y="28" width="180" height="120" rx="10" fill="#bfe4f5" stroke="#fff" stroke-width="9"/><circle cx="286" cy="66" r="17" fill="#f9b934"/>${paula(112, 176, 0.84)}${martin(368, 176, 0.84)}<ellipse cx="240" cy="318" rx="210" ry="36" fill="#a86f45"/><ellipse cx="240" cy="310" rx="210" ry="34" fill="#c48a5a"/>${at(160, 292, 0.62, T.cafe)}${at(320, 292, 0.62, T.cafe)}`,
};
