// A1 · los días de la semana y los meses del año (a1.3.1).
// semana = the seven names, weekend in orange; dia-<day> = week strip with one day marked (letters only);
// agenda-paula = Paula's week in pictures (letters only); mes-<month> = calendar page with the number of the month and a drawing (no words);
// fecha-<x> = calendar page with day, short month and a drawing; fecha-hoy = LUNES 12 OCTUBRE; calendario-<x> = month grid with one or all of a weekday ringed.
import { sans, sunRays, paula } from "../kit.mjs";
import { THINGS } from "./a1-u01.mjs";
import { T } from "./a1-u01-l13.mjs";

const R = (x, y, w, h, f, r = 0, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${more}/>`;
const txt = (x, y, t, size, fill = "#2b2b2b") => `<text x="${x}" y="${y}" text-anchor="middle" ${sans} font-weight="700" font-size="${size}" fill="${fill}">${t}</text>`;
const at = (x, y, s, g) => `<g transform="translate(${x} ${y}) scale(${s})">${g}</g>`;
const DAYS = ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"], LETTERS = [..."LMXJVSD"];
const BLUE = "#3b78c2", ORANGE = "#e88a2c";
const colorOf = (i) => (i > 4 ? ORANGE : BLUE);
const bg = (c) => R(0, 0, 480, 360, c);

const tile = (x, y, w, h, i, name) => `${R(x, y, w, h, "#fff", 12, `stroke="${colorOf(i)}" stroke-width="4"`)}${R(x, y, w, 40, colorOf(i), 10)}${txt(x + w / 2, y + 30, LETTERS[i], 28, "#fff")}${txt(x + w / 2, y + h / 2 + 30, name, 24)}`;
const semana = `${bg("#e4f0f7")}${["lunes", "martes", "miércoles", "jueves"].map((n, i) => tile(10 + i * 117, 34, 109, 136, i, n).replace(/font-size="24"/, 'font-size="21"')).join("")}${["viernes", "sábado", "domingo"].map((n, i) => tile(28 + i * 146, 194, 132, 136, i + 4, n)).join("")}`;

// The marked day is tall and coloured, the others are pale.
const strip = (n) => `${bg("#eef3f8")}${R(14, 70, 452, 220, "#fff", 20, 'stroke="#c3d3dc" stroke-width="4"')}${R(14, 70, 452, 46, "#c9483a", 18)}${[80, 180, 300, 400].map((x) => R(x - 5, 52, 10, 38, "#8b959f", 5)).join("")}
  ${LETTERS.map((l, i) => (i === n ? "" : R(28 + i * 61, 158, 56, 88, "#e6ebf0", 10) + txt(56 + i * 61, 214, l, 34, "#8b959f"))).join("")}
  ${R(20 + n * 61, 134, 72, 136, colorOf(n), 14, 'stroke="#fff" stroke-width="5"')}${txt(56 + n * 61, 220, LETTERS[n], 52, "#fff")}`;

const WEEK = [THINGS.museo[1], T.cafe, THINGS.libro[1], T.paella, THINGS.avion[1], T.playa, T.churros];
const agendaTile = (x, y, i) => `${R(x, y, 108, 156, "#fff", 12, `stroke="${colorOf(i)}" stroke-width="4"`)}${R(x, y, 108, 38, colorOf(i), 10)}${txt(x + 54, y + 29, LETTERS[i], 27, "#fff")}${at(x + 54, y + 98, 0.72, WEEK[i])}`;
const agenda = `${bg("#fdeedd")}${[0, 1, 2, 3].map((i) => agendaTile(12 + i * 116, 14, i)).join("")}${[4, 5, 6].map((i) => agendaTile(12 + (i - 4) * 116, 188, i)).join("")}<clipPath id="ag"><rect x="360" y="188" width="108" height="156" rx="12"/></clipPath>${R(360, 188, 108, 156, "#dcebf5", 12)}<g clip-path="url(#ag)">${paula(414, 262, 0.62)}</g>`;

// Drawings around (0, 0), about 150 wide.
const petals = (x, y, s, c) => at(x, y, s, `<path d="M0 0 V80" stroke="#5a9a48" stroke-width="7"/><path d="M0 56 q24 -22 34 -4 q-14 14 -34 4 Z" fill="#5a9a48"/>${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-20" rx="13" ry="20" fill="${c}" transform="rotate(${a})"/>`).join("")}<circle r="11" fill="#f9d04a"/>`);
const heart = `<path d="M0 62 C-116 -16 -66 -92 0 -36 C66 -92 116 -16 0 62 Z" fill="#e2483a"/>`;
const drop = (x, y) => `<path d="M${x} ${y} q-9 16 0 22 q9 -6 0 -22 Z" fill="#4fa3dc"/>`;
const cloud = (c) => `<g fill="${c}"><circle cx="-40" cy="-20" r="28"/><circle cx="0" cy="-38" r="36"/><circle cx="42" cy="-18" r="27"/><rect x="-62" y="-24" width="126" height="34" rx="17"/></g>`;
const leaf = (x, y, a, c) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 -40 Q32 -10 0 34 Q-32 -10 0 -40 Z" fill="${c}"/><path d="M0 -28 V50" stroke="#7a4a2c" stroke-width="4" stroke-linecap="round"/></g>`;
const flake = [0, 60, 120].map((a) => `<g transform="rotate(${a})"><path d="M0 -26 V26 M-8 -20 L0 -12 L8 -20 M-8 20 L0 12 L8 20" stroke="#6fb4e0" stroke-width="5" fill="none" stroke-linecap="round"/></g>`).join("");
const ART = {
  enero: `<circle cx="0" cy="42" r="40" fill="#fff" stroke="#b9d3e6" stroke-width="4"/><circle cx="0" cy="-22" r="28" fill="#fff" stroke="#b9d3e6" stroke-width="4"/><circle cx="-9" cy="-28" r="4" fill="#33383f"/><circle cx="9" cy="-28" r="4" fill="#33383f"/><path d="M0 -20 L26 -14 L0 -12 Z" fill="#f28c28"/><path d="M-26 2 H26" stroke="#c9483a" stroke-width="11" stroke-linecap="round"/>${at(-76, -30, 0.9, flake)}${at(76, -40, 0.9, flake)}${at(76, 46, 0.7, flake)}`,
  febrero: heart,
  marzo: `<path d="M0 -60 Q-60 -80 -46 -30 Q-20 -30 0 -60 Q60 -80 46 -30 Q20 -30 0 -60" fill="none" stroke="#c9483a" stroke-width="7"/><path d="M0 -60 Q-26 0 -34 30 M0 -60 Q26 0 34 30" stroke="#c9483a" stroke-width="7" fill="none" stroke-dasharray="12 10"/><circle cx="-34" cy="46" r="18" fill="#c9483a"/><circle cx="34" cy="46" r="18" fill="#fff" stroke="#d9c7b5" stroke-width="3"/>${petals(-86, -10, 0.7, "#f6f1ff").replace("#f6f1ff", "#b79be0")}${petals(86, -10, 0.7, "#b79be0")}`,
  abril: `<path d="M-78 4 Q-70 -66 0 -68 Q70 -66 78 4 Q58 -14 40 4 Q20 -14 0 4 Q-20 -14 -40 4 Q-58 -14 -78 4 Z" fill="#8a5fc0"/><path d="M0 0 V54 q0 16 16 16 q14 0 14 -14" stroke="#5a4a42" stroke-width="7" fill="none" stroke-linecap="round"/>${[[-92, -50], [92, -50], [-60, 30], [64, 28], [-96, 20], [98, 14]].map((p) => drop(...p)).join("")}`,
  mayo: `${petals(-62, 0, 1, "#e77f9b")}${petals(0, -26, 1.2, "#d8402b")}${petals(62, 0, 1, "#f28c28")}`,
  junio: `<circle r="42" fill="#f9b934"/>${sunRays(0, 0, 56, 80, 12, "#f7a92c", 9)}`,
  julio: at(0, 0, 1.45, T.playa),
  agosto: at(0, 4, 1.25, T.helado),
  septiembre: `${at(-26, 10, 1.15, THINGS.libro[1])}<g transform="translate(70 0) rotate(18)"><rect x="-9" y="-54" width="18" height="90" fill="#f2b632"/><path d="M-9 36 L0 60 L9 36 Z" fill="#efd3ae"/><path d="M-3 52 L0 60 L3 52 Z" fill="#33383f"/><rect x="-9" y="-66" width="18" height="14" rx="4" fill="#e77f9b"/></g>`,
  octubre: `${leaf(-60, -6, -24, "#d8702c")}${leaf(4, 10, 12, "#c9483a")}${leaf(64, -14, 34, "#e0a52c")}`,
  noviembre: `${cloud("#8f9aa8")}${[-46, -18, 10, 38].map((x, i) => drop(x, 24 + (i % 2) * 22)).join("")}`,
  diciembre: `<rect x="-10" y="50" width="20" height="26" fill="#8a5a3c"/><path d="M0 -70 L40 -20 H22 L56 20 H34 L68 56 H-68 L-34 20 H-56 L-22 -20 H-40 Z" fill="#3f8a4e"/><path d="M0 -88 L6 -74 L20 -72 L10 -62 L12 -48 L0 -55 L-12 -48 L-10 -62 L-20 -72 L-6 -74 Z" fill="#f9d04a"/><g fill="#e2483a"><circle cx="-18" cy="6" r="6"/><circle cx="26" cy="38" r="6"/><circle cx="4" cy="-28" r="6"/></g><g fill="#f9d04a"><circle cx="16" cy="8" r="6"/><circle cx="-30" cy="42" r="6"/></g>`,
  corona: `<path d="M-62 40 L-74 -34 L-34 2 L0 -54 L34 2 L74 -34 L62 40 Z" fill="#f2b632" stroke="#c98a1c" stroke-width="4" stroke-linejoin="round"/><g fill="#d8402b"><circle cx="0" cy="18" r="9"/><circle cx="-34" cy="22" r="7"/><circle cx="34" cy="22" r="7"/></g>`,
  tarta: `<rect x="-60" y="0" width="120" height="56" rx="10" fill="#e77f9b"/><path d="M-60 14 q15 18 30 0 t30 0 t30 0 t30 0 V6 Q60 -4 50 -4 H-50 Q-60 -4 -60 6 Z" fill="#fff"/>${[-30, 0, 30].map((x) => `<path d="M${x} -4 V-34" stroke="${BLUE}" stroke-width="7"/><path d="M${x} -56 q-9 14 0 20 q9 -6 0 -20 Z" fill="#f9b934"/>`).join("")}`,
};
const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const SEASON = ["#4f8fc4", "#4f8fc4", "#5a9a48", "#5a9a48", "#5a9a48", "#e09a2f", "#e09a2f", "#e09a2f", "#b8622e", "#b8622e", "#b8622e", "#4f8fc4"];
const page = (color, inner) => `${bg("#eef3f8")}${R(70, 36, 340, 306, "#fff", 22, `stroke="${color}" stroke-width="5"`)}<path d="M70 108 V58 Q70 36 92 36 H388 Q410 36 410 58 V108 Z" fill="${color}"/>${[140, 340].map((x) => R(x - 7, 14, 14, 44, "#8b959f", 7)).join("")}${inner}`;
const month = (i) => page(SEASON[i], txt(240, 94, i + 1, 56, "#fff") + at(240, 226, 1.15, ART[MONTHS[i]]));
const date = (day, m, art, s = 0.8) => page(SEASON[m], txt(240, 92, MONTHS[m].slice(0, 3).toUpperCase(), 48, "#fff") + txt(162, 262, day, 104) + at(320, 226, s, ART[art]));
const spain = `<g transform="translate(-72 -48) scale(.44)"><rect width="330" height="220" fill="#c60b1e"/><rect y="55" width="330" height="110" fill="#ffc400"/></g>`;

// Month grid: `rings` = the ringed days; the 1st is a Monday.
const grid = (col, all) => `${bg("#eef3f8")}${R(30, 16, 420, 330, "#fff", 18, 'stroke="#c3d3dc" stroke-width="4"')}${LETTERS.map((l, i) => R(38 + i * 58, 24, 56, 48, colorOf(i), 8) + txt(66 + i * 58, 59, l, 30, "#fff")).join("")}
  ${Array.from({ length: 28 }, (_, d) => { const c = d % 7, r = Math.floor(d / 7), on = c === col && (all || r === 1), x = 66 + c * 58, y = 110 + r * 62; return (on ? `<circle cx="${x}" cy="${y}" r="27" fill="#ffd84a" stroke="#e2483a" stroke-width="6"/>` : "") + txt(x, y + 9, d + 1, 25, on ? "#2b2b2b" : "#8b959f"); }).join("")}`;

export default {
  semana,
  ...Object.fromEntries(DAYS.map((d, i) => [`dia-${d}`, strip(i)])),
  "agenda-paula": agenda,
  ...Object.fromEntries(MONTHS.map((m, i) => [`mes-${m}`, month(i)])),
  "fecha-hoy": page("#c9483a", txt(240, 94, "LUNES", 52, "#fff") + txt(240, 236, "12", 124) + txt(240, 314, "octubre", 46, "#c9483a")),
  "fecha-reyes": date(6, 0, "corona"),
  "fecha-corazon": date(14, 1, "febrero"),
  "fecha-flores": date(1, 4, "mayo", 0.75),
  "fecha-playa": date(20, 6, "julio", 0.72),
  "fecha-bandera": page(SEASON[9], txt(240, 92, "OCT", 48, "#fff") + txt(162, 262, 12, 104) + at(320, 226, 1, spain)),
  "fecha-arbol": date(25, 11, "diciembre", 0.95),
  "fecha-tarta": date(12, 6, "tarta"),
  "calendario-un-lunes": grid(0, false),
  "calendario-los-lunes": grid(0, true),
  "calendario-un-sabado": grid(5, false),
  "calendario-los-domingos": grid(6, true),
  "calendario-un-jueves": grid(3, false),
  "calendario-los-viernes": grid(4, true),
};
