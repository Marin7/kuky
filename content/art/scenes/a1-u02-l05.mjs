// A1 · Los colores (a1.2.5) and El adjetivo y su concordancia (a1.2.6). No words in any picture.
// color-<x> = a paint splash; mezcla-<result> = two splashes and "?"; <coche|casa|maleta|puerta>-<color> = one thing in that colour;
// <coches|casas|maletas|puertas>-<color> = three; cinta-maletas = six suitcases with numbers 1-6 at the airport;
// adj-<grande|pequeno|nuevo|viejo|bonito|feo> = the thing under the arrow, or alone; pueblo-blanco = a white village by the sea.
import { sans, sunRays } from "../kit.mjs";

const R = (x, y, w, h, f, r = 0, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${more}/>`;
const P = (d, f, more = "") => `<path d="${d}" fill="${f}" ${more}/>`;
const C = (x, y, r, f, more = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${more}/>`;
const at = (thing, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${thing}</g>`;
export const COLOR = { rojo: "#d8302b", amarillo: "#f9d234", azul: "#2f6fd0", verde: "#3f9a4a", blanco: "#ffffff", negro: "#23272d", gris: "#98a0a8", marron: "#7a4a2c", rosa: "#f48fb5", naranja: "#f28a1e", morado: "#7d3fa8" };
const EDGE = "#5b5148";
const BG = R(0, 0, 480, 360, "#f3e9da");

// Things stand on (0, 0) = the middle of their bottom edge.
const splash = (c) => `<g fill="${c}" stroke="${EDGE}" stroke-width="3" stroke-linejoin="round"><path d="M-104 -10 C-138 -50 -96 -78 -84 -92 C-70 -140 -14 -112 8 -128 C46 -152 78 -112 86 -86 C130 -78 134 -30 104 -8 C112 40 74 40 66 26 C62 14 50 18 50 34 V74 C50 94 24 94 24 74 V44 C22 30 6 32 4 46 C0 62 -20 60 -22 46 C-26 26 -44 34 -50 42 C-76 62 -112 34 -104 -10 Z"/><circle cx="-128" cy="54" r="12"/><circle cx="124" cy="48" r="9"/><circle cx="112" cy="-122" r="13"/></g><path d="M-66 -58 Q-54 -84 -26 -84" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round" opacity=".55"/>`;
const car = (c, body = "") => `<ellipse cx="0" cy="0" rx="150" ry="10" fill="#000" opacity=".12"/>${P("M-86 -78 Q-66 -134 -34 -136 H30 Q58 -134 84 -78 Z", c, `stroke="${EDGE}" stroke-width="4"`)}${P("M-68 -80 Q-54 -122 -32 -124 H-6 V-80 Z M6 -80 V-124 H28 Q48 -122 64 -80 Z", "#bfe3f2")}${P("M-142 -22 V-54 Q-140 -80 -108 -82 H96 Q138 -78 142 -50 V-22 Z", c, `stroke="${EDGE}" stroke-width="4"`)}${R(-14, -66, 24, 6, EDGE, 3)}${C(134, -54, 8, "#fff3b0")}${body}${[-84, 84].map((x) => C(x, -20, 26, "#2b2f35") + C(x, -20, 12, "#e8edf0")).join("")}`;
const home = (c, roof = "#a5553b", extra = "") => `${R(-90, -130, 180, 130, c, 0, `stroke="${EDGE}" stroke-width="4"`)}${P("M-110 -128 L0 -206 L110 -128 Z", roof, `stroke="${EDGE}" stroke-width="4" stroke-linejoin="round"`)}${R(-20, -70, 40, 70, "#c9a27c", 3, `stroke="${EDGE}" stroke-width="3"`)}${C(10, -34, 4, EDGE)}${[-72, 38].map((x) => R(x, -104, 34, 36, "#bfe3f2", 2, `stroke="${EDGE}" stroke-width="3"`) + P(`M${x + 17} -104 v36 M${x} -86 h34`, "none", `stroke="${EDGE}" stroke-width="2"`)).join("")}${extra}`;
const bag = (c) => `${P("M-30 -176 V-206 Q-30 -216 -20 -216 H20 Q30 -216 30 -206 V-176", "none", `stroke="${EDGE}" stroke-width="10"`)}${C(-50, -6, 10, EDGE)}${C(50, -6, 10, EDGE)}${R(-74, -180, 148, 172, c, 18, `stroke="${EDGE}" stroke-width="4"`)}<path d="M-40 -166 V-22 M0 -166 V-22 M40 -166 V-22" stroke="#000" stroke-width="5" opacity=".18" stroke-linecap="round"/><path d="M-60 -150 V-110" stroke="#fff" stroke-width="7" opacity=".6" stroke-linecap="round"/>`;
const door = (c) => `${R(-74, -264, 148, 264, "#e8dccb", 4, `stroke="${EDGE}" stroke-width="4"`)}${R(-58, -248, 116, 248, c, 3, `stroke="${EDGE}" stroke-width="4"`)}${[-44, 8].map((x) => [-232, -116].map((y) => R(x, y, 36, 96, "#000", 3, 'opacity=".13"')).join("")).join("")}${C(44, -122, 7, "#e2b13c", `stroke="${EDGE}" stroke-width="2"`)}`;
const sky = `${R(0, 0, 480, 360, "#bfe4f5")}${sunRays(66, 58, 34, 48, 12, "#f7c64a", 5)}${C(66, 58, 27, "#f9b934")}`;
const road = `${sky}${R(0, 260, 480, 100, "#b9bfc6")}<path d="M10 330 H480" stroke="#fff" stroke-width="7" stroke-dasharray="46 30"/>`;
const grass = `${sky}${P("M0 268 Q240 236 480 268 V360 H0 Z", "#9ccb7a")}`;
const floor = `${BG}${R(0, 290, 480, 70, "#d8c3a5")}`;

const THING = { coche: [car, road, 300, 1.35, [[120, 200], [360, 200], [240, 330]], 0.76], casa: [home, grass, 316, 1.25, [[92, 296], [240, 316], [388, 296]], 0.66], maleta: [bag, floor, 326, 1.32, [[92, 320], [240, 320], [388, 320]], 0.86], puerta: [door, `${R(0, 0, 480, 360, "#efd9b8")}${R(0, 318, 480, 42, "#c9a27c")}`, 320, 1.1, [[90, 320], [240, 320], [390, 320]], 0.88] };
const one = (k, c) => THING[k][1] + at(THING[k][0](COLOR[c]), 240, THING[k][2], THING[k][3]);
const lot = `${sky}${R(0, 128, 480, 232, "#b9bfc6")}`;
const three = (k, c) => (k === "coche" ? lot : THING[k][1]) + THING[k][4].map(([x, y]) => at(THING[k][0](COLOR[c]), x, y, THING[k][5])).join("");
const each = (k, colors, f, plural = "") => Object.fromEntries(colors.map((c) => [`${k}${plural}-${c}`, f(k, c)]));

const mark = (t, x, y, size = 80) => `<text x="${x}" y="${y}" text-anchor="middle" ${sans} font-weight="700" font-size="${size}" fill="${EDGE}">${t}</text>`;
const mix = (a, b) => `${BG}${at(splash(COLOR[a]), 92, 184, 0.6)}${mark("+", 186, 204, 62)}${at(splash(COLOR[b]), 278, 184, 0.6)}${mark("=", 368, 204, 62)}${C(430, 184, 38, "#fff", `stroke="${EDGE}" stroke-width="4" stroke-dasharray="9 7"`)}${mark("?", 430, 204, 56)}`;
const down = (x, y) => P(`M${x - 11} ${y - 50} h22 v26 h17 L${x} ${y} L${x - 28} ${y - 24} h17 Z`, "#2e9e5b");
const flower = (x, y, c, s = 1) => at(`<path d="M0 0 V-26" stroke="#3f8a45" stroke-width="4"/>${[0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-40" r="7" fill="${c}" transform="rotate(${a} 0 -32)"/>`).join("")}${C(0, -32, 5, "#f9d046")}`, x, y, s);
const spark = (x, y, s) => at(P("M0 -20 L5 -5 L20 0 L5 5 L0 20 L-5 5 L-20 0 L-5 -5 Z", "#fff"), x, y, s);
const white = (x, y, w, h, dcol = COLOR.azul) => `${R(x, y - h, w, h, "#fff", 0, 'stroke="#c3ccd4" stroke-width="3"')}${P(`M${x - 5} ${y - h} h${w + 10} l-9 -15 h${-(w - 8)} Z`, "#c96a45")}${R(x + w / 2 - 10, y - 32, 20, 32, dcol, 2)}${[x + 12, x + w - 28].map((q) => R(q, y - h + 10, 16, 20, dcol, 2) + C(q + 4, y - h + 32, 4, COLOR.rojo) + C(q + 12, y - h + 32, 4, COLOR.rojo)).join("")}`;

export default {
  ...Object.fromEntries(Object.entries(COLOR).map(([n, c]) => [`color-${n}`, BG + at(splash(c), 240, 196, 1.35)])),
  "mezcla-naranja": mix("rojo", "amarillo"), "mezcla-verde": mix("azul", "amarillo"), "mezcla-gris": mix("blanco", "negro"), "mezcla-rosa": mix("rojo", "blanco"), "mezcla-morado": mix("azul", "rojo"),
  ...each("coche", ["rojo", "verde", "azul", "negro", "gris"], one), ...each("casa", ["rojo", "blanco", "amarillo", "verde"], one),
  ...each("maleta", ["morado", "amarillo", "negro", "marron"], one), ...each("puerta", ["azul", "verde", "blanco"], one),
  ...each("coche", ["rojo", "azul", "negro", "verde"], three, "s"), ...each("casa", ["rojo", "blanco", "amarillo", "verde"], three, "s"),
  ...each("maleta", ["morado", "gris", "negro", "marron"], three, "s"), ...each("puerta", ["azul", "verde"], three, "s"),
  "cinta-maletas": `${R(0, 0, 480, 360, "#dbe9f2")}${R(20, 18, 440, 70, "#33404d", 10)}${P("M44 56 l34 -10 l-12 -18 h10 l24 14 l22 -5 q9 0 4 8 l-76 20 Z", "#f9d234")}
    ${R(0, 304, 480, 56, "#4a545e")}${R(0, 292, 480, 14, "#707c88")}${["rojo", "verde", "negro", "rosa", "azul", "amarillo"].map((c, i) => at(bag(COLOR[c]), 44 + i * 78.5, 294, 0.46) + C(44 + i * 78.5, 334, 17, "#fff") + mark(i + 1, 44 + i * 78.5, 342, 23)).join("")}`,
  "adj-grande": floor + at(bag(COLOR.azul), 170, 330, 1.12) + at(bag(COLOR.azul), 382, 330, 0.42) + down(170, 72),
  "adj-pequeno": floor + at(bag(COLOR.azul), 150, 330, 1.12) + at(bag(COLOR.azul), 372, 330, 0.42) + down(372, 218),
  "adj-nuevo": road + at(car(COLOR.rojo), 240, 300, 1.35) + spark(120, 130, 1.2) + spark(370, 120, 1.5) + spark(300, 206, 0.8),
  "adj-viejo": `${R(0, 0, 480, 360, "#d5dadd")}${R(0, 260, 480, 100, "#a9aeb3")}${at(car("#b58a6a", `${P("M-110 -70 l28 -4 l8 20 l-26 10 Z M30 -62 l34 6 l-8 20 l-30 -6 Z", "#8a5535")}<path d="M22 -118 l12 14 l-8 8 l16 14" stroke="#fff" stroke-width="3" fill="none"/><path d="M-60 -46 l26 14 M-38 -50 l-18 20" stroke="#5b3a24" stroke-width="4"/>`), 246, 300, 1.35)}<g fill="#7d858c" opacity=".75">${C(36, 262, 15, "#7d858c")}${C(20, 232, 20, "#7d858c")}${C(38, 196, 25, "#7d858c")}</g>`,
  "adj-bonito": grass + at(home("#fff3d6", "#c96a45"), 240, 306, 1.2) + [60, 98, 384, 422].map((x, i) => flower(x, 326 + (i % 2) * 12, i % 2 ? COLOR.rosa : COLOR.rojo, 1.3)).join("") + P("M410 90 q-22 -30 -42 -6 q-12 22 42 58 q54 -36 42 -58 q-20 -24 -42 6 Z", "#e2486a"),
  "adj-feo": `${R(0, 0, 480, 360, "#aeb6bb")}${R(0, 262, 480, 98, "#8d8a72")}<g transform="rotate(-4 240 300)">${at(home("#8f9270", "#5a5146", `<path d="M-84 -62 l20 14 l-8 14 l22 16 M66 -58 l-14 18 l12 12" stroke="#3e4034" stroke-width="4" fill="none"/>${P("M50 -178 l22 16 l-26 8 Z", "#2f2a24")}<path d="M-72 -104 l34 36 M-38 -104 l-34 36" stroke="#5b3a24" stroke-width="8"/>`), 240, 308, 1.2)}</g>${R(392, 270, 46, 60, "#6b727a", 5)}${R(386, 262, 58, 11, "#525960", 4)}<path d="M400 252 q-8 -12 2 -22 M422 252 q-8 -12 2 -22" stroke="#6f7f3a" stroke-width="5" fill="none"/>`,
  "pueblo-blanco": `${sky}${P("M0 214 L90 140 L190 196 L320 118 L480 206 V360 H0 Z", "#7fae6e")}${R(0, 206, 480, 34, "#3f8fc8")}${P("M0 236 H480 V360 H0 Z", "#e6d5b0")}${white(28, 206, 92, 78)}${white(150, 200, 84, 82)}${white(268, 206, 92, 80)}${white(384, 204, 76, 76)}${white(0, 312, 116, 98)}${white(132, 316, 104, 92)}${white(252, 314, 112, 100)}${white(380, 312, 104, 92)}${[20, 124, 244, 372, 462].map((x) => flower(x, 346, COLOR.rojo, 1)).join("")}`,
};
export { car, home, bag, door, flower, sky, grass };
