// A1 · Unit 1 · Lesson 18 (el verbo, presente): persona-<yo|tu|el|ella|nosotros|vosotros|ellos|ellas> = someone speaks (bubble with the pronoun)
// and the people meant stand in a yellow light with an arrow; persona-<x>-q = the same with "…" in the bubble.
// verbo-<hablar|comer|beber|escribir|abrir> = someone doing it; tren-charla = Paula and a passenger; viaje-valencia = lunch: Martin eats, Paula drinks. No words.
import { paula, martin, person, chica, bubble, sunRays } from "../kit.mjs";
import { T as FOOD } from "./a1-u01-l13.mjs";

const SKIN = "#efbb97", M_SKIN = "#e9b48f", HOODIE = "#3f6b57", P_SHIRT = "#8fb4e3";
const bg = (c) => `<rect width="480" height="360" fill="${c}"/>`;
const floor = (wall, ground, y = 262) => `${bg(wall)}<rect y="${y}" width="480" height="${360 - y}" fill="${ground}"/><rect y="${y - 5}" width="480" height="7" fill="#fff"/>`;
const limb = (d, w, c) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const hand = (x, y, c = SKIN, r = 14) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const food = (n, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${FOOD[n]}</g>`;
const glass = (x, y, s = 1, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M-22 -34 H22 L17 36 H-17 Z" fill="#fff" opacity=".75"/><path d="M-20 -12 H20 L17 36 H-17 Z" fill="#6fc0ea"/><path d="M-22 -34 H22 L17 36 H-17 Z" fill="none" stroke="#fff" stroke-width="4"/></g>`;
const postcard = (x, y, s, a) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><rect x="-70" y="-42" width="140" height="84" rx="4" fill="#fff" stroke="#c9bdb0" stroke-width="2"/><path d="M4 -32 V32 M-58 -20 H-8 M-58 -4 H-8 M-58 12 H-20 M16 6 H58 M16 20 H58" stroke="#8fa3b8" stroke-width="4" stroke-linecap="round"/><rect x="38" y="-34" width="22" height="26" fill="#d8574a"/></g>`;

const friend = (x, y, s) => person(x, y, s, { hair: "#b5532a", style: "ponytail", shirt: "#e09a2f" });
const light = (x, hy, s) => `<ellipse cx="${x}" cy="${hy + 50 * s}" rx="${104 * s}" ry="${160 * s}" fill="#ffd84a"/>`;
const arrow = (x, hy, s) => `<path transform="translate(${x} ${hy - 78 * s}) scale(${Math.max(s, 0.7)})" d="M0 0 L-24 -26 H-10 V-52 H10 V-26 H24 Z" fill="#e2483a" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>`;
const meant = (list) => list.map(([, ...p]) => light(...p)).join("") + list.map(([draw, ...p]) => draw(...p) + arrow(...p)).join("");
const say = (x, text, sx, hy) => { const w = Math.max(96, text.length * 21 + 50); return bubble(x, 12, w, text, 38, "left", { x: sx + 44, y: hy - 50 }); };

const near = (list, speaker, x, hy, s) => floor("#e4f0f7", "#c3d3dc") + speaker + meant(list);
const PEOPLE = {
  yo: ["yo", (t) => floor("#fdeedd", "#e6c39c") + meant([[paula, 160, 196, 0.9]]) + say(256, t, 176, 200)],
  tu: ["tú", (t) => near([[martin, 372, 200, 0.82]], paula(100, 196, 0.84)) + say(140, t, 100, 196)],
  el: ["él", (t) => floor("#e6f1dd", "#bcd6a4") + meant([[martin, 376, 154, 0.58]]) + paula(100, 204, 0.88) + chica(224, 354, 0.32) + say(140, t, 100, 204)],
  ella: ["ella", (t) => floor("#e6f1dd", "#bcd6a4") + meant([[paula, 376, 154, 0.58]]) + martin(100, 204, 0.88) + chica(224, 354, 0.32) + say(140, t, 100, 204)],
  nosotros: ["nosotros", (t) => floor("#fdeedd", "#e6c39c") + light(130, 216, 0.78) + light(350, 216, 0.78) + martin(350, 216, 0.78) + arrow(350, 216, 0.78) + paula(130, 216, 0.78) + arrow(130, 216, 0.78) + say(184, t, 134, 222)],
  vosotros: ["vosotros", (t) => near([[martin, 268, 214, 0.68], [friend, 408, 214, 0.68]], paula(78, 214, 0.78)) + say(92, t, 78, 212)],
  ellos: ["ellos", (t) => floor("#e6f1dd", "#bcd6a4") + meant([[martin, 312, 166, 0.52], [friend, 420, 166, 0.52]]) + paula(88, 208, 0.86) + chica(204, 354, 0.3) + say(116, t, 88, 208)],
  ellas: ["ellas", (t) => floor("#e6f1dd", "#bcd6a4") + meant([[paula, 312, 166, 0.52], [friend, 420, 166, 0.52]]) + martin(88, 208, 0.86) + chica(204, 354, 0.3) + say(116, t, 88, 208)],
};

const table = (y, c = "#c48a5a", d = "#a86f45") => `<rect y="${y}" width="480" height="${360 - y}" fill="${d}"/><rect y="${y - 6}" width="480" height="14" fill="${c}"/>`;
const building = (x, y, w, c) => `<rect x="${x}" y="${y}" width="${w}" height="${280 - y}" fill="${c}"/>${[0, 1, 2].map((r) => [0.2, 0.6].map((k) => `<rect x="${x + w * k}" y="${y + 18 + r * 46}" width="${w * 0.2}" height="26" fill="#fff" opacity=".8"/>`).join("")).join("")}`;

export default {
  ...Object.fromEntries(Object.entries(PEOPLE).flatMap(([k, [word, draw]]) => [[`persona-${k}`, draw(word)], [`persona-${k}-q`, draw("…")]])),
  "verbo-hablar": `${floor("#f6e6f0", "#dcbfd2")}${paula(110, 212, 0.84)}${martin(370, 212, 0.84)}${bubble(24, 14, 150, "¡Hola!", 32, "left", { x: 140, y: 146 })}${bubble(262, 34, 200, "¿Qué tal?", 32, "left", { x: 338, y: 152 })}`,
  "verbo-comer": `${bg("#fde3c4")}${martin(226, 130, 0.96)}${table(296)}${food("paella", 226, 300, 1.35)}${limb("M296 238 Q376 262 330 196", 28, HOODIE)}<path d="M328 188 L262 156" stroke="#8b959f" stroke-width="6" stroke-linecap="round"/><path d="M270 160 L252 144 M266 158 L246 152 M264 160 L248 162" stroke="#8b959f" stroke-width="3.5" stroke-linecap="round"/><circle cx="250" cy="152" r="7" fill="#f4bf3f"/>${hand(326, 188, M_SKIN)}`,
  "verbo-beber": `${bg("#d9eef8")}${person(220, 146, 0.98, { hair: "#7a3f22", style: "bob", shirt: "#d8574a" })}${table(318)}${limb("M292 262 Q374 280 316 206", 28, "#d8574a")}${glass(276, 184, 1.05, -58)}${hand(304, 196)}<g fill="#6fc0ea"><path d="M400 90 q-22 34 0 46 q22 -12 0 -46 Z"/><path d="M438 150 q-14 22 0 30 q14 -8 0 -30 Z"/><path d="M60 110 q-18 28 0 38 q18 -10 0 -38 Z"/></g>`,
  "verbo-escribir": `${bg("#e8efdc")}${paula(230, 122, 0.94)}${table(272)}${postcard(214, 312, 1.05, -4)}${limb("M300 226 Q360 290 288 296", 26, P_SHIRT)}<path d="M246 306 L292 256" stroke="#e09a2f" stroke-width="9" stroke-linecap="round"/><path d="M246 306 L251 301" stroke="#33383f" stroke-width="9" stroke-linecap="round"/>${hand(272, 290)}${postcard(410, 320, 0.6, 12)}`,
  "verbo-abrir": `${floor("#f3e0c8", "#cda77c", 318)}<rect x="246" y="40" width="180" height="280" fill="#fff"/><rect x="260" y="54" width="152" height="266" fill="#bfe4f5"/><circle cx="350" cy="112" r="24" fill="#f9b934"/>${sunRays(350, 112, 31, 42, 12, "#f7c64a", 5)}<path d="M260 262 Q340 236 412 262 V320 H260 Z" fill="#a9cf8a"/>
    <path d="M260 54 L306 78 V346 L260 320 Z" fill="#a8623a"/><path d="M269 82 L296 96 V184 L269 172 Z M269 200 L296 212 V310 L269 296 Z" fill="#8a4d2b"/>${person(122, 166, 0.92, { hair: "#4a3324", style: "short", shirt: "#3b78c2" })}${limb("M190 262 Q232 268 276 206", 26, "#3b78c2")}<circle cx="294" cy="198" r="9" fill="#f2c14a"/>${hand(284, 200)}`,
  "tren-charla": `${bg("#dfe6ec")}<rect x="40" y="26" width="400" height="180" rx="22" fill="#fff"/><rect x="52" y="38" width="376" height="156" rx="14" fill="#bfe4f5"/><circle cx="240" cy="76" r="20" fill="#f9b934"/><path d="M52 160 Q140 96 230 150 Q320 96 428 150 V180 Q428 194 414 194 H66 Q52 194 52 180 Z" fill="#a9cf8a"/>
    <rect x="22" y="120" width="170" height="260" rx="30" fill="#c9483a"/><rect x="288" y="120" width="170" height="260" rx="30" fill="#c9483a"/>${paula(108, 178, 0.82)}${person(372, 178, 0.82, { hair: "#2b1d17", style: "bun", shirt: "#f2b632", skin: "#c98d63" })}<rect x="196" y="282" width="88" height="12" rx="5" fill="#8b959f"/><rect x="234" y="292" width="12" height="70" fill="#8b959f"/>${glass(240, 256, 0.7)}`,
  "viaje-valencia": `${bg("#cfe8f6")}${building(0, 70, 96, "#f0c27a")}${building(96, 110, 80, "#e59a86")}${building(306, 100, 84, "#f3dc9a")}${building(390, 60, 90, "#d8a0a8")}<rect y="270" width="480" height="90" fill="#e6d3b4"/>${person(240, 126, 0.74, { hair: "#33261e", style: "short", shirt: "#ffffff", moustache: true })}<path d="M226 208 L240 216 L254 208 V226 L240 218 L226 226 Z" fill="#22262c"/>
    ${martin(104, 164, 0.8)}${paula(376, 164, 0.8)}<ellipse cx="240" cy="322" rx="226" ry="44" fill="#fff"/><ellipse cx="240" cy="315" rx="226" ry="42" fill="#f3e6d2"/>${food("paella", 128, 304, 0.95)}${postcard(244, 322, 0.55, -8)}${limb("M438 246 Q470 292 426 262", 22, P_SHIRT)}${glass(406, 252, 0.72)}${hand(424, 258, SKIN, 12)}`,
};
