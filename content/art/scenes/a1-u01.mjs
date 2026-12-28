// Scenes of A1 · Unidad 1. Key = picture name in the image library.
import { paula, martin, person, chica, bubble, sunRays, stars, face, smile, flat, sad, pin, house, student, kitchen, classroom, serif, sans } from "../kit.mjs";

// Flags for lesson 4 (países y nacionalidades): a flat flag on a pole, no text.
export const flag = (inner) => `
    <rect width="480" height="360" fill="#eef3f8"/>
    <circle cx="70" cy="300" r="46" fill="#f7fafd"/><circle cx="420" cy="70" r="36" fill="#f7fafd"/>
    <rect x="76" y="40" width="10" height="300" rx="4" fill="#8a6a50"/><circle cx="81" cy="38" r="9" fill="#d9b25b"/>
    <g transform="translate(86 60)"><rect x="4" y="6" width="330" height="220" rx="6" fill="#000" opacity=".08"/>
      <svg width="330" height="220" viewBox="0 0 330 220"><rect width="330" height="220" fill="#fff"/>${inner}</svg>
      <rect width="330" height="220" fill="none" stroke="#c9d3dd" stroke-width="2"/></g>`;
export const v3 = (a, b, c) => `<rect width="110" height="220" fill="${a}"/><rect x="110" width="110" height="220" fill="${b}"/><rect x="220" width="110" height="220" fill="${c}"/>`;
export const h3 = (a, b, c) => `<rect width="330" height="74" fill="${a}"/><rect y="73" width="330" height="74" fill="${b}"/><rect y="146" width="330" height="74" fill="${c}"/>`;

// Lesson 5 (mi familia): Paula's relatives. FAMILY = [x, y in the tree, how to draw them, background of the portrait].
const FAMILY = {
  abuelo: [190, 48, { hair: "#d9d6d1", style: "bald", shirt: "#7a8f5a", glasses: true, moustache: true, old: true }, "#e9efe0"],
  abuela: [290, 48, { hair: "#d9d6d1", style: "bun", shirt: "#a86a9a", old: true }, "#f3e6f0"],
  padre: [66, 164, { hair: "#6b5a4e", style: "short", shirt: "#4f7fae", moustache: true }, "#e3edf6"],
  madre: [164, 164, { hair: "#5a3222", style: "bob", shirt: "#d8574a" }, "#fae5e0"],
  tio: [316, 164, { hair: "#5a3222", style: "short", shirt: "#e09a2f", beard: true }, "#fdf0d9"],
  tia: [414, 164, { hair: "#c98a3a", style: "bob", shirt: "#3f9b8a", glasses: true }, "#e0f2ee"],
  hermano: [50, 290, { hair: "#2b1d17", style: "short", shirt: "#6aa04f" }, "#e8f2e0"],
  hermana: [202, 290, { hair: "#2b1d17", style: "ponytail", shirt: "#f2b632" }, "#fdf3d8"],
  primo: [320, 290, { hair: "#c98a3a", style: "curly", shirt: "#7a6bb5" }, "#ebe7f6"],
  prima: [410, 290, { hair: "#c98a3a", style: "long", shirt: "#e77f9b" }, "#fce8ee"],
};
const portrait = (name) => `
    <rect width="480" height="360" fill="${FAMILY[name][3]}"/>
    <circle cx="240" cy="186" r="158" fill="#fff" opacity=".55"/>
    ${person(240, 170, 1.15, FAMILY[name][2])}`;
const LABEL = { tio: "tío", tia: "tía" };
/** The family tree. mark: names ringed in red (the rest fades, except Paula); labels: write every word. */
const tree = ({ mark = [], labels = false } = {}) => {
  const node = (name, x, y, draw, bg) => {
    const on = mark.includes(name), me = name === "paula", text = me ? "yo" : LABEL[name] ?? name, w = text.length * 10 + 18;
    return `<circle cx="${x}" cy="${y}" r="37" fill="#fbf4ea"/><g opacity="${mark.length && !on && !me ? 0.4 : 1}">
      <clipPath id="c-${name}"><circle cx="${x}" cy="${y}" r="37"/></clipPath>
      <circle cx="${x}" cy="${y}" r="37" fill="${bg}"/><g clip-path="url(#c-${name})">${draw(x, y + 2, 0.42)}</g>
      <circle cx="${x}" cy="${y}" r="${on ? 39 : 37}" fill="none" stroke="${on ? "#d8402b" : me ? "#3b78c2" : "#c9b8a8"}" stroke-width="${on ? 8 : me ? 5 : 3}"/></g>
      ${labels || (me && mark.length) ? `<rect x="${x - w / 2}" y="${y + 26}" width="${w}" height="25" rx="12.5" fill="${me ? "#3b78c2" : "#fff"}" stroke="${me ? "#3b78c2" : "#c9b8a8"}" stroke-width="2"/>
      <text x="${x}" y="${y + 44}" text-anchor="middle" ${sans} font-weight="700" font-size="17" fill="${me ? "#fff" : "#3a2820"}">${text}</text>` : ""}`;
  };
  return `
    <rect width="480" height="360" fill="#fbf4ea"/>
    <path d="M190 48 H290 M240 48 V106 M164 106 H316 M164 106 V164 M316 106 V164 M66 164 H164 M115 164 V228 M50 228 H202 M50 228 V290 M126 228 V290 M202 228 V290 M316 164 H414 M365 164 V228 M320 228 H410 M320 228 V290 M410 228 V290" stroke="#b39a80" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${Object.entries(FAMILY).map(([n, [x, y, look, bg]]) => node(n, x, y, (cx, cy, s) => person(cx, cy, s, look), bg)).join("")}
    ${node("paula", 126, 290, (cx, cy, s) => paula(cx, cy, s), "#e3edf6")}`;
};
const relatives = Object.keys(FAMILY);

// Lesson 6 (números): numero-<n> = the digits and that many suitcases (tens: one tower of ten blocks each);
// cuenta-<x> = things to count, no digits; cartel-<x> = numbers seen on a trip.
const NUM_COLORS = ["#3b78c2", "#3f8f5f", "#d98a1f", "#c9483a", "#6c5fb0"];
export const suitcase = (x, y, s, color) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-9 -16 v-9 h18 v9" stroke="#6b4a36" stroke-width="4" fill="none" stroke-linejoin="round"/>
  <rect x="-22" y="-16" width="44" height="34" rx="6" fill="${color}"/><path d="M-11 -16 v34 M11 -16 v34" stroke="#fff" stroke-width="3" opacity=".55"/></g>`;
const digits = (n, y, size, color) => `<text x="240" y="${y}" text-anchor="middle" ${sans} font-weight="700" font-size="${size}" fill="${color}">${n}</text>`;
const number = (n) => {
  const color = NUM_COLORS[(n > 20 ? n / 10 : n - 1) % 5], bg = `<rect width="480" height="360" fill="#fbf4ea"/>`;
  if (n > 20) {
    const k = n / 10, x0 = 240 - ((k - 1) * 42) / 2;
    return `${bg}${digits(n, 168, 170, color)}${Array.from({ length: k }, (_, i) => Array.from({ length: 10 }, (_, j) =>
      `<rect x="${x0 + i * 42 - 15}" y="${200 + j * 13}" width="30" height="11" rx="3" fill="${color}" opacity="${j % 2 ? 0.7 : 1}"/>`).join("")).join("")}`;
  }
  const cols = n > 10 ? 10 : 5, gap = n > 10 ? 43 : 72, size = n > 10 ? 0.78 : 1.15, lines = Math.ceil(n / cols);
  return `${bg}${digits(n, 178, 180, color)}${Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols);
    return suitcase(240 + ((i % cols) - (inRow - 1) / 2) * gap, (lines === 1 ? 278 : 248) + row * 66, size, row && n > 10 ? "#e0a93a" : color);
  }).join("")}`;
};
const NUMBERS = [...Array.from({ length: 20 }, (_, i) => i + 1), 30, 40, 50, 60, 70, 80, 90, 100];
const count = (bg, spots, thing) => `<rect width="480" height="360" fill="${bg}"/>${spots.map(([x, y]) => `<g transform="translate(${x} ${y})">${thing}</g>`).join("")}`;
const spots = (...lines) => lines.flatMap((k, r) => Array.from({ length: k }, (_, i) => [240 + (i - (k - 1) / 2) * (k > 3 ? 112 : 140), (360 / lines.length) * (r + 0.5)]));
const taxi = `<path d="M-32 -8 L-20 -30 H18 L32 -8 Z" fill="#fff" stroke="#8a8f96" stroke-width="2"/><rect x="-52" y="-10" width="104" height="28" rx="9" fill="#fff" stroke="#8a8f96" stroke-width="2"/>
  <path d="M-18 -10 L-13 -25 H-2 V-10 Z M4 -10 V-25 H14 L22 -10 Z" fill="#9fd0ea"/><path d="M-26 17 L-12 -9 H2 L-12 17 Z" fill="#d8402b"/>
  <rect x="-13" y="-41" width="26" height="11" rx="3" fill="#3fa860"/><circle cx="-28" cy="19" r="11" fill="#33383f"/><circle cx="28" cy="19" r="11" fill="#33383f"/><circle cx="-28" cy="19" r="4" fill="#cfd4da"/><circle cx="28" cy="19" r="4" fill="#cfd4da"/>`;
const plane = `<g transform="rotate(-14)"><path d="M-46 -6 L-58 -30 H-44 L-26 -8 Z" fill="#d8574a"/><path d="M-50 -8 H28 Q54 -6 54 4 Q54 12 30 12 H-36 Q-50 10 -50 -8 Z" fill="#fff" stroke="#8aa4bd" stroke-width="2"/>
  <path d="M-6 4 L-30 36 H-14 L20 4 Z" fill="#d8574a"/><g fill="#6fa8d0"><circle cx="-18" cy="-1" r="3.5"/><circle cx="-4" cy="-1" r="3.5"/><circle cx="10" cy="-1" r="3.5"/><circle cx="24" cy="-1" r="3.5"/></g></g>`;
const coffee = `<ellipse cx="0" cy="40" rx="58" ry="10" fill="#fff" stroke="#d9c7b5" stroke-width="2"/><path d="M36 -6 q28 0 22 20 q-4 14 -28 12" stroke="#fff" stroke-width="9" fill="none"/>
  <path d="M-40 -18 H40 L32 28 Q30 38 20 38 H-20 Q-30 38 -32 28 Z" fill="#fff" stroke="#d9c7b5" stroke-width="2"/><ellipse cx="0" cy="-18" rx="40" ry="9" fill="#7a4a2c"/>
  <path d="M-12 -34 q-8 -12 2 -24 M12 -34 q-8 -12 2 -24" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>`;
const book = `<g transform="rotate(-6)"><rect x="-32" y="-42" width="64" height="84" rx="5" fill="#fff"/><path d="M-32 -42 H26 Q32 -42 32 -36 V34 H-24 Q-32 34 -32 42 Z" fill="#3f8f5f"/><rect x="-14" y="-26" width="34" height="18" rx="3" fill="#f9d77a"/><path d="M-22 -42 V34" stroke="#2f6f49" stroke-width="3"/></g>`;
const hotel = `<rect x="-36" y="-52" width="72" height="104" rx="3" fill="#f0c9a0" stroke="#b98a5e" stroke-width="2"/><rect x="-42" y="-60" width="84" height="22" rx="4" fill="#c0533b"/>
  <text x="0" y="-44" text-anchor="middle" ${sans} font-weight="700" font-size="15" fill="#fff">HOTEL</text><g fill="#7fb8de"><rect x="-26" y="-28" width="14" height="16"/><rect x="-7" y="-28" width="14" height="16"/><rect x="12" y="-28" width="14" height="16"/><rect x="-26" y="-2" width="14" height="16"/><rect x="-7" y="-2" width="14" height="16"/><rect x="12" y="-2" width="14" height="16"/></g><rect x="-9" y="26" width="18" height="26" fill="#8a5a3c"/>`;

// Lesson 7 (¿cómo estás hoy?): Martin (-o) and Paula (-a) with the same six moods, no words. MOODS = [mood, background, signs behind the person].
const cloud = (x, y, s, fill) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${fill}"><circle cx="-34" cy="4" r="24"/><circle cx="0" cy="-10" r="34"/><circle cx="36" cy="4" r="25"/><rect x="-56" y="2" width="116" height="27" rx="13"/></g>`;
const zeta = (x, y, size) => `<text x="${x}" y="${y}" ${serif} font-weight="700" font-size="${size}" fill="#e8ecff">z</text>`;
const wiggle = (x) => `<path d="M${x} 110 q16 18 0 36 t0 36 t0 36" stroke="#b79ad6" stroke-width="7" fill="none" stroke-linecap="round"/>`;
const MOODS = {
  contento: ["happy", "#fff0c2", `${sunRays(78, 76, 46, 62, 12, "#f7c64a", 6)}<circle cx="78" cy="76" r="36" fill="#f9b934"/>
    <g fill="#e8574a"><path d="M400 96 c-18 -26 -50 -4 0 34 c50 -38 18 -60 0 -34 Z"/><path d="M428 196 c-10 -15 -29 -2 0 20 c29 -22 10 -35 0 -20 Z"/></g>`],
  triste: ["sad", "#cfdbe6", `${cloud(90, 70, 1, "#8fa1b3")}${cloud(394, 74, 1, "#8fa1b3")}
    <path d="M60 120 l-8 26 M94 120 l-8 26 M128 120 l-8 26 M76 166 l-8 26 M364 124 l-8 26 M398 124 l-8 26 M432 124 l-8 26 M416 170 l-8 26" stroke="#5a8fc0" stroke-width="6" stroke-linecap="round"/>`],
  cansado: ["tired", "#4a5a8c", `${stars([[60, 60], [130, 40], [50, 170], [440, 190], [330, 36]])}<path d="M96 84 a40 40 0 1 0 40 54 a32 32 0 0 1 -40 -54 Z" fill="#fdf1c7"/>
    ${zeta(350, 120, 40)}${zeta(386, 88, 54)}${zeta(428, 52, 68)}`],
  enfadado: ["angry", "#f6b9a6", `<path d="M84 50 L62 104 H88 L70 158 L122 88 H94 L112 50 Z" fill="#d8402b"/><path d="M396 50 L374 104 H400 L382 158 L434 88 H406 L424 50 Z" fill="#d8402b"/>`],
  nervioso: ["nervous", "#ece2f6", `${wiggle(52)}${wiggle(88)}${wiggle(384)}${wiggle(420)}`],
  enfermo: ["sick", "#dcebdc", `<g transform="translate(48 60)"><rect width="84" height="84" rx="14" fill="#fff"/><path d="M42 16 V68 M16 42 H68" stroke="#d8402b" stroke-width="16"/></g>
    <g transform="translate(386 214)"><rect x="-22" y="-86" width="44" height="22" rx="5" fill="#d9a441"/><rect x="-32" y="-64" width="64" height="104" rx="12" fill="#a8603a"/><rect x="-32" y="-36" width="64" height="44" fill="#fff"/><path d="M0 -29 V1 M-15 -14 H15" stroke="#d8402b" stroke-width="7"/></g>`],
};
const moods = Object.entries(MOODS).flatMap(([name, [mood, bg, signs]]) => [["", martin], ["a", paula]].map(([fem, who]) =>
  [`estar-${name === "triste" ? `triste-${fem ? "paula" : "martin"}` : fem ? name.replace(/o$/, "a") : name}`, `<rect width="480" height="360" fill="${bg}"/>${signs}${who(240, 176, 1.12, { mood })}`]));
const grin = (x, y, r) => `M${x - r * 0.5} ${y + r * 0.12} Q${x} ${y + r * 0.95} ${x + r * 0.5} ${y + r * 0.12} Z`;
const mug = (bg, fill, mouth) => `<rect width="480" height="360" fill="${bg}"/>${face(240, 180, 120, fill, mouth)}`;

// Lesson 8 (el, la, los, las): cosa-<x> = one thing, cosas-<x> = three of the same thing, never any words. Each thing is drawn around (0, 0), about 110 wide.
const museum = `<path d="M-56 -20 L0 -54 L56 -20 Z" fill="#e9d3a8" stroke="#b9995f" stroke-width="2" stroke-linejoin="round"/><rect x="-50" y="-20" width="100" height="9" fill="#d9bd86"/><rect x="-44" y="-11" width="88" height="48" fill="#c9a86c"/>
  <g fill="#fbf1dc"><rect x="-44" y="-11" width="11" height="48"/><rect x="-22" y="-11" width="11" height="48"/><rect x="11" y="-11" width="11" height="48"/><rect x="33" y="-11" width="11" height="48"/></g><rect x="-8" y="6" width="16" height="31" fill="#7a4f32"/>
  <rect x="-52" y="37" width="104" height="7" fill="#e9d3a8"/><rect x="-58" y="44" width="116" height="7" fill="#d9bd86"/><circle cx="0" cy="-33" r="7" fill="#c0533b"/>`;
const cheese = `<path d="M-52 6 L30 -34 Q52 -22 52 6 Z" fill="#fbdc7c"/><path d="M-52 6 H52 V38 H-52 Z" fill="#f4bf3f"/><g fill="#dba02a"><circle cx="-28" cy="23" r="8"/><circle cx="6" cy="17" r="6"/><circle cx="32" cy="27" r="7"/></g><ellipse cx="22" cy="-10" rx="8" ry="5" fill="#e9bd4c"/>`;
const phone = `<rect x="-28" y="-54" width="56" height="108" rx="10" fill="#33383f"/><rect x="-23" y="-42" width="46" height="80" rx="3" fill="#9fd0ea"/><circle cx="0" cy="46" r="4.5" fill="#cfd4da"/><rect x="-8" y="-50" width="16" height="3" rx="1.5" fill="#8b959f"/>
  <g><rect x="-17" y="-34" width="14" height="14" rx="3" fill="#6aa04f"/><rect x="3" y="-34" width="14" height="14" rx="3" fill="#f2b632"/><rect x="-17" y="-12" width="14" height="14" rx="3" fill="#d8574a"/><rect x="3" y="-12" width="14" height="14" rx="3" fill="#fff"/></g>`;
const home = `<g transform="translate(0 -8)">${house(-44, 0, 88, "#fbf4ea", "#c0533b", "#9fd0ea")}</g>`;
const bag = suitcase(0, 6, 2.3, "#c9483a");
const key = `<g transform="rotate(-35)"><circle cx="-34" cy="0" r="20" fill="none" stroke="#d9a02c" stroke-width="11"/><path d="M-14 0 H52 M32 2 V18 M48 2 V20" stroke="#d9a02c" stroke-width="11" stroke-linecap="round" fill="none"/></g>`;
const map = `<path d="M-54 -32 L-18 -42 L18 -32 L54 -42 V32 L18 42 L-18 32 L-54 42 Z" fill="#cfe8c0" stroke="#8fae7c" stroke-width="2" stroke-linejoin="round"/><path d="M-18 -42 L18 -32 V42 L-18 32 Z" fill="#b9dba6"/>
  <path d="M-54 6 Q-30 -8 -10 8 T54 0" stroke="#74acdf" stroke-width="7" fill="none"/><path d="M-40 26 L-22 14 L4 24 L30 -14" stroke="#d8402b" stroke-width="3.5" stroke-dasharray="7 5" fill="none"/>${pin(30, -14, 0.45)}`;
const photo = `<g transform="rotate(-5)"><rect x="-50" y="-46" width="100" height="94" rx="3" fill="#fff" stroke="#d3cabd" stroke-width="2"/><rect x="-42" y="-38" width="84" height="64" fill="#a9d8f0"/><circle cx="22" cy="-20" r="9" fill="#f9c63f"/><path d="M-42 26 L-16 -10 L4 14 L18 0 L42 26 Z" fill="#6aa04f"/></g>`;
const one = (bg, thing, s = 2.5) => `<rect width="480" height="360" fill="${bg}"/><g transform="translate(240 180) scale(${s})">${thing}</g>`;
const three = (bg, thing) => `<rect width="480" height="360" fill="${bg}"/>${[[130, 100], [350, 100], [240, 262]].map(([x, y]) => `<g transform="translate(${x} ${y}) scale(1.42)">${thing}</g>`).join("")}`;
export const THINGS = {
  libro: ["#fbf0d2", book], museo: ["#cfe8f6", museum], queso: ["#e6eef6", cheese], telefono: ["#f6e3d6", phone], hotel: ["#dff0dc", hotel], avion: ["#cfe8f6", plane], mapa: ["#fdeedd", map],
  maleta: ["#eef2e6", bag], casa: ["#d6ecc8", home], llave: ["#e4e0f2", key], foto: ["#f3e0c8", photo],
};
const things = Object.entries(THINGS).flatMap(([name, [bg, thing]]) => [[`cosa-${name}`, one(bg, thing)], [`cosas-${name}`, three(bg, thing)]]);

// Lesson 9 (la hora): hora-<h>-<mm> = clock with hands, digital-<h>-<mm> = alarm clock with digits,
// minutos-<x> = only the long hand, with its part of the hour coloured (green "y", orange "menos").
const at = (deg, r) => [240 + r * Math.sin((deg * Math.PI) / 180), 180 - r * Math.cos((deg * Math.PI) / 180)].map((n) => n.toFixed(1)).join(" ");
const dial = (bg = "#e7f1f7") => `<rect width="480" height="360" fill="${bg}"/><circle cx="240" cy="186" r="164" fill="#000" opacity=".08"/><circle cx="240" cy="180" r="164" fill="#2f4a63"/><circle cx="240" cy="180" r="149" fill="#fffdf8"/>`;
const ticks = () => Array.from({ length: 60 }, (_, i) => `<path d="M${at(i * 6, 146)} L${at(i * 6, i % 5 ? 141 : 136)}" stroke="#2f4a63" stroke-width="${i % 5 ? 2 : 5}"/>`).join("")
  + Array.from({ length: 12 }, (_, i) => { const [x, y] = at((i + 1) * 30, 115).split(" "); return `<text x="${x}" y="${+y + 11}" text-anchor="middle" ${sans} font-weight="700" font-size="32" fill="#2b2b2b">${i + 1}</text>`; }).join("");
const hand = (deg, r, w, color) => `<path d="M${at(deg + 180, 18)} L${at(deg, r)}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
const hub = `<circle cx="240" cy="180" r="11" fill="#2f4a63"/>`;
const slice = (from, to, color) => `<path d="M240 180 L${at(from, 146)} A146 146 0 0 1 ${at(to, 146)} Z" fill="${color}"/>`;
const clock = (h, m) => dial() + ticks() + hand((h % 12) * 30 + m / 2, 60, 15, "#d8402b") + hand(m * 6, 94, 9, "#2f4a63") + hub;
const minutes = (m) => dial(m <= 30 ? "#e6f3e2" : "#fdeedd") + (m <= 30 ? slice(0, m * 6, "#a9d99a") : slice(m * 6, 360, "#fac57c")) + ticks() + hand(m * 6, 94, 11, "#2f4a63") + hub;
const digital = (t) => `<rect width="480" height="360" fill="#fdf0e2"/><rect y="290" width="480" height="70" fill="#d9b48f"/><path d="M130 280 l-16 32 M350 280 l16 32" stroke="#2f4a63" stroke-width="16" stroke-linecap="round"/>
    <rect x="52" y="82" width="376" height="206" rx="34" fill="#3b78c2"/><rect x="80" y="110" width="320" height="150" rx="14" fill="#10281c"/><rect x="200" y="62" width="80" height="24" rx="10" fill="#d8402b"/>
    <text x="240" y="222" text-anchor="middle" ${sans} font-weight="700" font-size="104" fill="#7ff0a0">${t}</text>`;
const CLOCKS = ["1:00", "2:00", "10:00", "3:00", "3:15", "3:30", "3:45", "1:15", "1:30", "12:45", "5:00", "10:30", "12:00", "4:00", "6:30", "9:15", "7:45", "11:10", "8:50", "5:15", "12:30", "1:50", "2:15", "6:00", "9:30", "10:50", "1:20", "4:55"];
const DIGITAL = ["7:15", "2:30", "12:55", "4:20", "10:40", "8:05"];
const MINUTES = { "y-cinco": 5, "y-diez": 10, "y-cuarto": 15, "y-veinte": 20, "y-media": 30, "menos-veinte": 40, "menos-cuarto": 45, "menos-diez": 50, "menos-cinco": 55 };
const TRAINS = [["Madrid", "9:15"], ["Sevilla", "13:00"], ["Valencia", "17:30"], ["Bilbao", "20:45"]];
export const tag = (x, y, text, color, size = 26) => { const w = text.length * size * 0.56 + 22; return `<rect x="${x - w / 2}" y="${y - size * 0.75}" width="${w}" height="${size * 1.5}" rx="${size * 0.5}" fill="${color}"/><text x="${x}" y="${y + size * 0.36}" text-anchor="middle" ${sans} font-weight="700" font-size="${size}" fill="#fff">${text}</text>`; };
const TIME_SCENES = {
  ...Object.fromEntries(CLOCKS.map((t) => [`hora-${t.replace(":", "-")}`, clock(...t.split(":").map(Number))])),
  ...Object.fromEntries(DIGITAL.map((t) => [`digital-${t.replace(":", "-")}`, digital(t)])),
  ...Object.fromEntries(Object.entries(MINUTES).map(([n, m]) => [`minutos-${n}`, minutes(m)])),
  "reloj-y-menos": dial("#f4f7fa") + slice(0, 180, "#a9d99a") + slice(180, 360, "#fac57c") + ticks() + tag(302, 184, "y", "#3f8a45", 44) + tag(170, 184, "menos", "#c8701a", 32) + hub
    + tag(240, 22, "en punto", "#2f4a63") + tag(428, 184, "cuarto", "#3f8a45", 24) + tag(240, 340, "media", "#3f8a45") + tag(52, 184, "cuarto", "#c8701a", 24),
  "panel-trenes": `<rect width="480" height="360" fill="#dfe7ee"/><rect x="20" y="18" width="440" height="244" rx="14" fill="#16283a"/><rect x="20" y="18" width="440" height="46" rx="14" fill="#3b78c2"/>
    <text x="42" y="51" ${sans} font-weight="700" font-size="27" fill="#fff">Trenes</text>
    ${TRAINS.map(([c, t], i) => `<text x="42" y="${104 + i * 46}" ${sans} font-weight="700" font-size="32" fill="#fff">${c}</text><text x="438" y="${104 + i * 46}" text-anchor="end" ${sans} font-weight="700" font-size="32" fill="#ffd25e">${t}</text>`).join("")}
    <path d="M0 346 H480" stroke="#7f8a94" stroke-width="8"/><path d="M60 334 V296 Q60 278 78 278 H376 Q420 280 440 334 Z" fill="#fff" stroke="#b9c4ce" stroke-width="2"/><path d="M60 322 H434 L440 334 H60 Z" fill="#c9483a"/>
    <g fill="#7fb8de"><rect x="82" y="290" width="52" height="20" rx="4"/><rect x="148" y="290" width="52" height="20" rx="4"/><rect x="214" y="290" width="52" height="20" rx="4"/><rect x="280" y="290" width="52" height="20" rx="4"/><path d="M350 290 H376 Q394 292 408 310 H350 Z"/></g>`,
};

export default {
  ...TIME_SCENES,
  ...Object.fromEntries(things),
  "cosa-playa": `<rect width="480" height="360" fill="#bfe4f5"/>${sunRays(390, 74, 46, 62, 12, "#f7c64a", 6)}<circle cx="390" cy="74" r="36" fill="#f9b934"/><rect y="150" width="480" height="90" fill="#3f9fd0"/><path d="M0 176 q20 -12 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="#fff" stroke-width="4" fill="none" opacity=".7"/>
    <path d="M0 236 Q120 214 240 234 T480 226 V360 H0 Z" fill="#f5dda4"/><path d="M150 312 L172 120" stroke="#8a5a3c" stroke-width="8" stroke-linecap="round"/><path d="M58 146 Q92 58 178 92 Q264 74 284 172 Z" fill="#d8574a"/><path d="M112 152 Q134 84 178 92 Q214 100 228 165 Z" fill="#fff"/>
    <path d="M226 322 L330 274 L430 292 L330 344 Z" fill="#3f9b8a"/><path d="M252 324 L354 278 M296 334 L398 286" stroke="#fff" stroke-width="6" opacity=".7"/>`,
  "cosa-habitacion": `<rect width="480" height="360" fill="#f3e2c9"/><rect y="280" width="480" height="80" fill="#b98a5e"/><rect x="310" y="44" width="124" height="116" rx="4" fill="#a9d8f0" stroke="#fff" stroke-width="10"/><path d="M372 44 V160" stroke="#fff" stroke-width="7"/>
    <rect x="40" y="130" width="22" height="180" rx="8" fill="#8a5a3c"/><rect x="50" y="222" width="260" height="66" rx="10" fill="#fff"/><path d="M130 214 H300 Q316 214 316 230 V290 H130 Z" fill="#4f7fae"/><rect x="64" y="192" width="72" height="40" rx="14" fill="#fff" stroke="#ddd2c2" stroke-width="3"/><rect x="300" y="286" width="16" height="26" fill="#8a5a3c"/>
    <rect x="96" y="54" width="120" height="78" rx="3" fill="#cfe8c0" stroke="#c99a3a" stroke-width="7"/><path d="M100 128 L142 84 L166 108 L182 94 L212 128 Z" fill="#6aa04f"/><rect x="356" y="222" width="80" height="84" rx="5" fill="#96633f"/><circle cx="396" cy="262" r="5" fill="#e8c46a"/><path d="M396 222 V196" stroke="#6b4a36" stroke-width="6"/><path d="M372 198 L382 166 H410 L420 198 Z" fill="#f9d77a"/>`,
  "cosa-dia": `<rect width="480" height="360" fill="#a9dcf5"/>${sunRays(240, 128, 76, 104, 14, "#f7c64a", 9)}<circle cx="240" cy="128" r="62" fill="#f9b934"/>${cloud(84, 84, 0.8, "#fff")}${cloud(404, 176, 0.8, "#fff")}<path d="M0 286 Q120 226 240 276 T480 262 V360 H0 Z" fill="#8cc06a"/>`,
  "cosa-mano": `<rect width="480" height="360" fill="#dcebf5"/><g stroke="#efbb97" stroke-linecap="round" fill="none"><path d="M196 190 L178 88" stroke-width="36"/><path d="M228 180 L222 60" stroke-width="37"/><path d="M262 180 L268 66" stroke-width="37"/><path d="M294 196 L314 100" stroke-width="34"/><path d="M200 256 L130 194" stroke-width="38"/></g>
    <path d="M178 186 Q246 150 312 192 L302 262 Q290 302 276 306 H214 Q194 296 184 256 Z" fill="#efbb97"/><path d="M202 226 Q240 206 288 220 M206 256 Q246 240 262 206" stroke="#e3a984" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M206 298 H284 L294 360 H196 Z" fill="#8fb4e3"/>`,
  ...Object.fromEntries(moods),
  "cara-muy-bien": mug("#dff2e1", "#7fcf7a", grin),
  "cara-bien": mug("#fff3cf", "#ffd25e", smile),
  "cara-regular": mug("#fdebd3", "#f7b25a", flat),
  "cara-mal": mug("#fbdcd6", "#ee8573", sad),
  ...Object.fromEntries(NUMBERS.map((n) => [`numero-${n}`, number(n)])),
  "cuenta-gatos": `<rect width="480" height="360" fill="#f3ead9"/><rect y="270" width="480" height="90" fill="#dcc3a0"/>${[100, 240, 380].map((x) => chica(x, 300, 0.52)).join("")}`,
  "cuenta-cafes": count("#e8c9a4", spots(2, 2), coffee),
  "cuenta-taxis": count("#dfe5ea", spots(3, 2), taxi),
  "cuenta-hoteles": count("#dff0dc", spots(3, 3), hotel),
  "cuenta-aviones": count("#cfe8f6", spots(2, 3, 2), plane),
  "cuenta-libros": count("#fbf0d2", spots(3, 3, 3), `<g transform="scale(.95)">${book}</g>`),
  "cartel-taxi": `<rect width="480" height="360" fill="#cfe8f6"/><rect y="250" width="480" height="110" fill="#8d949c"/><path d="M0 316 H480" stroke="#fff" stroke-width="6" stroke-dasharray="40 26"/>
    <g transform="translate(240 226) scale(3.4)">${taxi}</g><circle cx="318" cy="222" r="36" fill="#fff" stroke="#33383f" stroke-width="4"/><text x="318" y="240" text-anchor="middle" ${sans} font-weight="700" font-size="50" fill="#33383f">8</text>`,
  "cartel-habitacion": `<rect width="480" height="360" fill="#f0dcc0"/><rect y="320" width="480" height="40" fill="#a86a4a"/><rect x="130" y="30" width="220" height="292" rx="6" fill="#6b4630"/><rect x="144" y="44" width="192" height="278" rx="3" fill="#96633f"/>
    <rect x="164" y="214" width="152" height="90" rx="4" fill="none" stroke="#7a4f32" stroke-width="5"/><rect x="180" y="76" width="120" height="92" rx="12" fill="#f7e3a8" stroke="#c99a3a" stroke-width="5"/><text x="240" y="147" text-anchor="middle" ${sans} font-weight="700" font-size="70" fill="#5a3a26">15</text>
    <circle cx="314" cy="192" r="10" fill="#e8c46a"/>${suitcase(406, 296, 1.7, "#3b78c2")}`,
  "cartel-puerta": `<rect width="480" height="360" fill="#e4edf4"/><rect y="290" width="480" height="70" fill="#c3ced8"/><rect x="34" y="150" width="412" height="140" fill="#a9d4ec" stroke="#7f95a8" stroke-width="6"/><path d="M240 150 V290" stroke="#7f95a8" stroke-width="6"/>
    <g transform="translate(130 226) scale(1.4)">${plane}</g><rect x="130" y="24" width="220" height="108" rx="12" fill="#f6c52e"/><text x="286" y="104" text-anchor="middle" ${sans} font-weight="700" font-size="76" fill="#22262b">11</text><g transform="translate(192 80) scale(.8)">${plane}</g>`,
  "cartel-maleta": `<rect width="480" height="360" fill="#eef2e6"/>${suitcase(240, 146, 5, "#c9483a")}<rect x="90" y="238" width="300" height="18" rx="6" fill="#8b959f"/><path d="M130 256 H350 L372 342 H108 Z" fill="#59636d"/><rect x="160" y="270" width="160" height="58" rx="6" fill="#10281c"/>
    <text x="240" y="314" text-anchor="middle" ${sans} font-weight="700" font-size="42" fill="#7df2a4">20 kg</text>`,
  "cartel-precio": `<rect width="480" height="360" fill="#fdeedd"/><g transform="translate(240 180) rotate(-6)"><path d="M-190 0 L-120 -96 H180 Q192 -96 192 -84 V84 Q192 96 180 96 H-120 Z" fill="#f9b934" stroke="#d9932a" stroke-width="5" stroke-linejoin="round"/><circle cx="-128" cy="0" r="16" fill="#fdeedd" stroke="#d9932a" stroke-width="5"/><text x="44" y="40" text-anchor="middle" ${sans} font-weight="700" font-size="112" fill="#7a2f1f">50 €</text></g>`,
  "cartel-kilometros": `<rect width="480" height="360" fill="#cfe8f6"/><path d="M0 270 Q120 210 240 262 T480 240 V360 H0 Z" fill="#a9cf8a"/><rect x="130" y="180" width="14" height="150" fill="#8b959f"/><rect x="336" y="180" width="14" height="150" fill="#8b959f"/>
    <rect x="50" y="50" width="380" height="154" rx="14" fill="#2467b3" stroke="#fff" stroke-width="6"/><text x="240" y="112" text-anchor="middle" ${sans} font-weight="700" font-size="46" fill="#fff">Madrid</text><text x="240" y="178" text-anchor="middle" ${sans} font-weight="700" font-size="58" fill="#fff">100 km</text>`,
  "familia-arbol": tree({ labels: true }),
  ...Object.fromEntries(relatives.map((n) => [`familia-${n}`, portrait(n)])),
  ...Object.fromEntries(relatives.map((n) => [`familia-${n}-q`, tree({ mark: [n] })])),
  "bandera-espana": flag(`<rect width="330" height="220" fill="#c60b1e"/><rect y="55" width="330" height="110" fill="#ffc400"/>`),
  "bandera-rumania": flag(v3("#002b7f", "#fcd116", "#ce1126")),
  "bandera-francia": flag(v3("#0055a4", "#ffffff", "#ef4135")),
  "bandera-italia": flag(v3("#009246", "#ffffff", "#ce2b37")),
  "bandera-alemania": flag(h3("#1a1a1a", "#dd0000", "#ffce00")),
  "bandera-portugal": flag(`<rect width="132" height="220" fill="#006600"/><rect x="132" width="198" height="220" fill="#ff0000"/>
      <circle cx="132" cy="110" r="44" fill="none" stroke="#ffcc00" stroke-width="9"/><path d="M110 86 h44 v30 q0 22 -22 26 q-22 -4 -22 -26 Z" fill="#fff" stroke="#ff0000" stroke-width="5"/>`),
  "bandera-mexico": flag(v3("#006847", "#ffffff", "#ce1126") + `<ellipse cx="165" cy="114" rx="22" ry="26" fill="#8c5a2b"/><path d="M141 140 q24 16 48 0" stroke="#3f8a3a" stroke-width="6" fill="none"/>`),
  "bandera-argentina": flag(h3("#74acdf", "#ffffff", "#74acdf") + `<circle cx="165" cy="110" r="20" fill="#f6b40e"/><g stroke="#f6b40e" stroke-width="5" stroke-linecap="round">
      <path d="M165 80 v-8 M165 140 v8 M135 110 h-8 M195 110 h8 M144 89 l-6 -6 M186 131 l6 6 M186 89 l6 -6 M144 131 l-6 6"/></g>`),

  "saludo-hola": `
    <rect width="480" height="360" fill="#f6e3d6"/>
    <circle cx="430" cy="60" r="28" fill="#fbeee4"/><circle cx="240" cy="330" r="40" fill="#fbeee4"/>
    ${paula(112, 205, 0.9, { arm: "wave" })}
    ${martin(378, 210, 0.9, { arm: "waveLeft" })}
    ${bubble(16, 22, 140, "¡Hola!", 32, "right")}
    ${bubble(324, 22, 140, "¡Hola!", 32, "left")}`,

  "saludo-noches": `
    <rect width="480" height="360" fill="#2f3b66"/>
    <g transform="translate(300 18)">
      <rect width="150" height="104" rx="6" fill="#8a6a5a"/>
      <rect x="8" y="8" width="134" height="88" rx="3" fill="#1d2b55"/>
      <circle cx="104" cy="44" r="22" fill="#fdf1c7"/><circle cx="116" cy="36" r="20" fill="#1d2b55"/>
      ${stars([[30, 30], [56, 64], [24, 78], [76, 24], [126, 80]])}
      <path d="M75 8 V96 M8 52 H142" stroke="#8a6a5a" stroke-width="5"/>
    </g>
    <rect x="150" y="128" width="320" height="120" rx="14" fill="#8a5a3c"/>
    <rect x="162" y="140" width="296" height="108" rx="10" fill="#a06a47"/>
    <ellipse cx="248" cy="226" rx="62" ry="22" fill="#f4efe6"/>
    <ellipse cx="372" cy="226" rx="62" ry="22" fill="#f4efe6"/>
    ${paula(248, 210, 0.56, { sleep: true })}
    ${martin(372, 212, 0.56, { sleep: true })}
    <rect y="318" width="480" height="42" fill="#4a3b52"/>
    <path d="M140 254 Q150 236 196 238 L432 238 Q474 236 480 254 L480 318 L140 318 Z" fill="#8fb4e3"/>
    <path d="M140 254 Q150 236 196 238 L432 238 Q474 236 480 254 L480 266 L140 266 Z" fill="#eef4fc"/>
    <path d="M200 286 h40 M290 296 h40 M380 284 h40" stroke="#7a9fd1" stroke-width="5" stroke-linecap="round"/>
    <text x="300" y="166" font-family="Georgia, serif" font-weight="700" font-size="20" fill="#fdf1c7">z</text>
    <text x="312" y="150" font-family="Georgia, serif" font-weight="700" font-size="26" fill="#fdf1c7">Z</text>
    <text x="424" y="164" font-family="Georgia, serif" font-weight="700" font-size="20" fill="#fdf1c7" opacity=".85">z</text>
    ${chica(78, 330, 0.34)}
    ${bubble(12, 100, 196, "¡Buenas noches!", 22, "left", { x: 80, y: 196 })}`,

  "saludo-dias": `
    ${kitchen()}
    ${paula(120, 196, 0.9, { arm: "cup" })}
    ${martin(360, 200, 0.9, { arm: "cup" })}
    ${bubble(8, 24, 186, "¡Buenos días!", 22, "right", { x: 136, y: 114 })}`,

  "saludo-luego": `
    <rect width="480" height="360" fill="#e6f0e4"/>
    <rect y="318" width="480" height="42" fill="#c9b49a"/>
    <g transform="translate(70 96)">
      <circle r="40" fill="#fff" stroke="#5c7d6a" stroke-width="6"/>
      ${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<line x1="${Math.cos(a) * 30}" y1="${Math.sin(a) * 30}" x2="${Math.cos(a) * 35}" y2="${Math.sin(a) * 35}" stroke="#5c7d6a" stroke-width="2.5" stroke-linecap="round"/>`; }).join("")}
      <line x1="0" y1="0" x2="0" y2="-22" stroke="#2f3e36" stroke-width="4" stroke-linecap="round"/>
      <line x1="0" y1="0" x2="18" y2="8" stroke="#2f3e36" stroke-width="3.5" stroke-linecap="round"/>
      <circle r="4" fill="#b5381f"/>
    </g>
    <rect x="264" y="34" width="190" height="326" fill="#9a6c45"/>
    <defs><linearGradient id="out" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe3f5"/><stop offset="1" stop-color="#fff6dc"/></linearGradient></defs>
    <rect x="276" y="46" width="166" height="314" fill="url(#out)"/>
    <path d="M276 300 Q340 284 442 296 L442 360 L276 360 Z" fill="#9cc97a"/>
    <ellipse cx="320" cy="120" rx="26" ry="10" fill="#fff"/><ellipse cx="400" cy="90" rx="20" ry="8" fill="#fff"/>
    ${paula(362, 200, 0.9, { arm: "waveLeft" })}
    <path d="M442 46 L478 30 L478 360 L442 360 Z" fill="#cfa173"/>
    <circle cx="468" cy="210" r="5" fill="#f2d16b"/>
    ${chica(96, 344, 0.36)}
    ${bubble(108, 50, 182, "¡Hasta luego!", 24, "right")}`,

  "saludo-tardes": `
    ${classroom()}
    ${paula(232, 186, 0.72, { arm: "waveLeft" })}
    ${student(64, "#5a3a22", "#e8574a")}
    ${student(184, "#e2b65c", "#6aa04f", { ponytail: true, skin: "#f1c6a6" })}
    ${student(304, "#1f1a18", "#f9b934", { skin: "#c98f6a" })}
    ${student(424, "#a8542e", "#8fb4e3", { skin: "#f1c6a6" })}
    ${bubble(282, 156, 186, "¡Buenas tardes!", 22, "left")}`,

  "saludo-adios": `
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4ebf7"/><stop offset="1" stop-color="#f6e3d6"/></linearGradient></defs>
    <rect width="480" height="360" fill="url(#g)"/>
    <g fill="#fff"><ellipse cx="250" cy="64" rx="36" ry="14"/><ellipse cx="274" cy="54" rx="22" ry="14"/><ellipse cx="440" cy="150" rx="30" ry="12"/></g>
    <g transform="translate(350 40) rotate(-12)">
      <path d="M0 10 L90 10 Q104 10 104 18 Q104 26 90 26 L0 26 Z" fill="#fff" stroke="#9fb3c4" stroke-width="2"/>
      <path d="M40 10 L22 -14 L36 -14 L62 10 Z M40 26 L22 50 L36 50 L62 26 Z M4 10 L-6 -6 L4 -6 L16 10 Z" fill="#8fb4e3"/>
      <circle cx="78" cy="18" r="3" fill="#7a9fd1"/><circle cx="66" cy="18" r="3" fill="#7a9fd1"/>
    </g>
    <path d="M340 76 q-40 20 -80 14" stroke="#fff" stroke-width="4" stroke-dasharray="6 10" fill="none" stroke-linecap="round"/>
    ${paula(104, 200, 0.86, { arm: "wave" })}
    ${martin(286, 204, 0.86, { arm: "wave" })}
    <g transform="translate(386 236)">
      <rect x="20" y="-18" width="44" height="22" rx="8" fill="none" stroke="#7a3b3b" stroke-width="7"/>
      <rect x="0" y="0" width="84" height="114" rx="12" fill="#c0533b"/>
      <rect x="20" y="0" width="8" height="114" fill="#a8432f"/><rect x="56" y="0" width="8" height="114" fill="#a8432f"/>
    </g>
    ${bubble(14, 22, 132, "¡Adiós!", 30, "right")}`,

  "pregunta-llamas": `
    <rect width="480" height="360" fill="#f6e3d6"/>
    <circle cx="420" cy="60" r="30" fill="#fbeee4"/><circle cx="60" cy="310" r="36" fill="#fbeee4"/>
    ${paula(150, 190, 0.95, { arm: "wave" })}
    <g transform="translate(282 92) rotate(5)">
      <rect width="176" height="150" rx="14" fill="#d8402b"/>
      <text x="88" y="34" text-anchor="middle" ${sans} font-weight="700" font-size="26" fill="#fff">HOLA</text>
      <text x="88" y="54" text-anchor="middle" ${sans} font-size="15" fill="#fff">me llamo</text>
      <rect x="10" y="64" width="156" height="72" rx="6" fill="#fff"/>
      <text x="88" y="114" text-anchor="middle" ${serif} font-style="italic" font-size="34" fill="#2b2b2b">Paula</text>
    </g>`,

  "pregunta-quetal": `
    <rect width="480" height="360" fill="#eaf3fb"/>
    ${paula(140, 196, 0.95)}
    ${bubble(214, 30, 196, "¡Bien, gracias!", 24, "left")}
    ${face(300, 190, 34, "#ffd25e", smile, true)}
    ${face(372, 214, 26, "#e9d9a6", flat, false)}
    ${face(430, 240, 22, "#e9d9a6", sad, false)}
    <path d="M276 248 l14 14 l26 -30" stroke="#3f9b5a" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,

  "pregunta-anos": `
    <rect width="480" height="360" fill="#fdf0e2"/>
    <g>
      <path d="M78 150 q-6 40 12 70" stroke="#b9a38c" stroke-width="2" fill="none"/>
      <ellipse cx="78" cy="118" rx="30" ry="36" fill="#e8574a"/>
      <path d="M128 168 q4 40 -10 64" stroke="#b9a38c" stroke-width="2" fill="none"/>
      <ellipse cx="128" cy="138" rx="26" ry="32" fill="#8fb4e3"/>
      <path d="M400 150 q-8 40 6 70" stroke="#b9a38c" stroke-width="2" fill="none"/>
      <ellipse cx="400" cy="116" rx="30" ry="36" fill="#f9b934"/>
    </g>
    <g transform="translate(240 0)">
      <ellipse cx="0" cy="318" rx="150" ry="16" fill="#e3cdb6"/>
      <rect x="-120" y="238" width="240" height="76" rx="10" fill="#c9845a"/>
      <rect x="-96" y="182" width="192" height="62" rx="10" fill="#f2c3c9"/>
      <path d="M-96 196 q16 14 32 0 t32 0 t32 0 t32 0 t32 0 t32 0" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M-120 252 q20 14 40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="#f6e3d6" stroke-width="8" fill="none" stroke-linecap="round"/>
      <text x="-26" y="176" text-anchor="middle" ${sans} font-weight="700" font-size="70" fill="#8fb4e3" stroke="#6d93c4" stroke-width="2">3</text>
      <text x="26" y="176" text-anchor="middle" ${sans} font-weight="700" font-size="70" fill="#8fb4e3" stroke="#6d93c4" stroke-width="2">1</text>
      <path d="M-26 108 q-8 -12 0 -24 q8 12 0 24 Z M26 108 q-8 -12 0 -24 q8 12 0 24 Z" fill="#f9b934"/>
      <line x1="-26" y1="110" x2="-26" y2="122" stroke="#3a2820" stroke-width="2"/>
      <line x1="26" y1="110" x2="26" y2="122" stroke="#3a2820" stroke-width="2"/>
    </g>`,

  "pregunta-dedicas": `
    <rect width="480" height="360" fill="#eef2e6"/>
    <rect x="198" y="34" width="256" height="170" rx="8" fill="#8a5a3c"/>
    <rect x="208" y="44" width="236" height="150" rx="4" fill="#2f5b46"/>
    <text x="326" y="98" text-anchor="middle" ${serif} font-size="32" fill="#f4f1e8">¡Hola!</text>
    <text x="326" y="148" text-anchor="middle" ${serif} font-size="26" fill="#f4f1e8">a · e · i · o · u</text>
    <rect x="300" y="190" width="40" height="8" rx="2" fill="#f4f1e8"/>
    ${paula(130, 196, 0.95, { arm: "wave" })}
    <g transform="translate(330 262)">
      <rect x="0" y="62" width="120" height="22" rx="3" fill="#c0533b"/>
      <rect x="10" y="40" width="104" height="22" rx="3" fill="#8fb4e3"/>
      <rect x="4" y="18" width="112" height="22" rx="3" fill="#f9b934"/>
      <rect x="16" y="-2" width="92" height="20" rx="3" fill="#6aa04f"/>
      <line x1="10" y1="73" x2="110" y2="73" stroke="#fff" stroke-width="2" opacity=".6"/>
      <line x1="20" y1="51" x2="104" y2="51" stroke="#fff" stroke-width="2" opacity=".6"/>
    </g>`,

  "pregunta-dondeeres": `
    <rect width="480" height="360" fill="#e7f1f7"/>
    <circle cx="210" cy="180" r="126" fill="#7fb8de"/>
    <path d="M170 70 C200 60 250 66 262 92 C276 118 248 130 236 152 C226 172 240 196 226 214 C210 232 184 224 178 200 C172 176 150 172 136 156 C120 138 136 100 170 70 Z" fill="#8cc271"/>
    <path d="M100 196 C120 190 140 204 146 226 C152 252 132 276 112 268 C94 260 86 222 100 196 Z" fill="#8cc271"/>
    <path d="M270 200 C292 192 316 206 312 232 C306 260 282 270 268 250 C256 232 256 208 270 200 Z" fill="#8cc271"/>
    <circle cx="210" cy="180" r="126" fill="none" stroke="#5c97c0" stroke-width="5"/>
    <path d="M90 180 h240 M210 54 v252" stroke="#fff" stroke-width="2" opacity=".35"/>
    ${pin(214, 128, 1.1)}
    <g transform="translate(350 196) rotate(-8)">
      <rect width="96" height="128" rx="8" fill="#7a2f3a"/>
      <circle cx="48" cy="52" r="20" fill="none" stroke="#e8c46a" stroke-width="3"/>
      <path d="M28 52 h40 M48 32 v40" stroke="#e8c46a" stroke-width="2"/>
      <rect x="22" y="90" width="52" height="6" rx="3" fill="#e8c46a"/>
    </g>`,

  "pregunta-vives": `
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe8f6"/><stop offset="1" stop-color="#f2f7f0"/></linearGradient></defs>
    <rect width="480" height="360" fill="url(#g)"/>
    <g fill="#fff"><ellipse cx="80" cy="60" rx="38" ry="14"/><ellipse cx="380" cy="48" rx="32" ry="12"/></g>
    <rect y="290" width="480" height="70" fill="#b7d79a"/>
    <rect y="300" width="480" height="20" fill="#d9cbb8"/>
    ${house(30, 214, 96, "#f2d6b3", "#b5523b", "#cfe8f6")}
    ${house(186, 188, 112, "#fff1dc", "#c0533b", "#cfe8f6")}
    ${house(354, 218, 92, "#e6d8c8", "#8a5a3c", "#cfe8f6")}
    ${pin(242, 132, 1.5)}`,
};
