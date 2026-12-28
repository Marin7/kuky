// A1 · Unit 7 (Hace buen tiempo). Without words unless said:
// estacion-<primavera|verano|otono|invierno> = the same tree in each season; estaciones-ano = the four, with names and months;
// cosa-<flor|hoja|muneco>; gerundio-ahora (question and answer in the bubbles), gerundio-hotel = six numbered windows, one person busy in each
// (1 sleeps, 2 reads, 3 eats, 4 plays the guitar, 5 dances, 6 writes); tiempo-<sol|nublado|lluvia|nieve|viento|tormenta|niebla>;
// termometro-<35|20|5|menos-5> (degrees written); tiempo-mapa = Spain with the weather in six cities; perfecto-hoy (bubbles),
// perfecto-lista = Paula's list in Madrid (museum, paella, photos done; postcard, shopping not), perfecto-comido|roto|dicho;
// invierno-<bucarest|madrid|norte|canarias> (temperature written), invierno-<esqui|chocolate|castanas|sarmale>,
// invierno-mapa = winter temperatures in five places, invierno-tarde = sunset in Bucarest 16:40 and Madrid 17:50.
import { paula, martin, person, chica, bubble, sunRays, stars, sans, house } from "../kit.mjs";
import { figure } from "./a1-u01-l22.mjs";

const R = (x, y, w, h, f, r = 0, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${more}/>`;
const P = (d, f, more = "") => `<path d="${d}" fill="${f}" ${more}/>`;
const L = (d, c, w, more = "") => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const C = (x, y, r, f, more = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${more}/>`;
const G = (x, y, s, inner, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${inner}</g>`;
const T = (x, y, t, size = 24, fill = "#4a3324") => `<text x="${x}" y="${y}" text-anchor="middle" ${sans} font-weight="700" font-size="${size}" fill="${fill}">${t}</text>`;
const label = (x, y, t, size = 22) => { const w = t.length * size * 0.58 + 22; return `${R(x - w / 2, y - size * 0.8, w, size * 1.5, "#fff", size * 0.75, 'stroke="#d9c7b5" stroke-width="2"')}${T(x, y + size * 0.3, t, size, "#7a3b10")}`; };

// Weather signs, centred on 0,0, about 110 wide.
const cloud = (c = "#fff") => `<g fill="${c}"><circle cx="-28" cy="4" r="24"/><circle cx="4" cy="-12" r="32"/><circle cx="34" cy="6" r="22"/><rect x="-50" y="2" width="106" height="27" rx="13"/></g>`;
const sun = (r = 30) => `${sunRays(0, 0, r * 1.25, r * 1.7, 12, "#f7c64a", r / 5)}${C(0, 0, r, "#f9b934")}`;
const flake = L("M-9 0 H9 M-5 -8 L5 8 M5 -8 L-5 8", "#fff", 3.5);
const drop = (c = "#3a8cc8") => L("M3 -9 L-3 9", c, 5);
const bolt = P("M8 -30 L-18 8 H-2 L-10 36 L20 -6 H3 L16 -30 Z", "#f9c22e", 'stroke="#d99a1c" stroke-width="2" stroke-linejoin="round"');
const wind = (c = "#fff") => L("M-60 -14 H20 Q44 -14 42 -32 Q38 -46 24 -40 M-44 6 H50 Q72 8 68 26 Q62 38 50 30 M-60 26 H10 Q30 28 26 44 Q20 54 10 46", c, 7);
const scatter = (one, pts) => pts.map(([x, y]) => G(x, y, 1, one)).join("");
const RAIN = [[40, 150], [90, 190], [30, 240], [150, 160], [210, 200], [262, 156], [330, 190], [390, 150], [446, 196], [420, 250], [60, 300], [446, 300], [240, 130], [120, 130], [360, 126]];
const SNOW = [[36, 60], [96, 116], [46, 170], [150, 50], [216, 98], [276, 44], [340, 104], [404, 56], [446, 130], [30, 262], [440, 230], [130, 200]];

// The tree of the four seasons.
const trunk = P("M-18 150 Q-8 80 -12 30 L-62 -24 L-52 -32 L-6 4 L-4 -58 H8 L10 2 L54 -36 L64 -28 L16 32 Q12 90 24 150 Z", "#7a5033");
const crown = (c, d) => `${[[-58, -40, 44], [0, -84, 54], [58, -44, 46], [-6, -30, 50], [34, -86, 40], [-40, -82, 40]].map(([x, y, r]) => C(x, y, r, c)).join("")}${[[-30, -60, 16], [26, -92, 14], [50, -34, 16], [-62, -30, 12], [0, -26, 14]].map(([x, y, r]) => C(x, y, r, d)).join("")}`;
const flower = (c, m = "#f9c22e") => `${[0, 72, 144, 216, 288].map((a) => `<g transform="rotate(${a})">${C(0, -10, 8, c)}</g>`).join("")}${C(0, 0, 6, m)}`;
const stalk = (c, h = 34) => `${L(`M0 0 V${h}`, "#4f9a4a", 5)}${flower(c)}`;
const leaf = (c, v = "#8f3d14") => `${P("M0 -26 Q26 -8 16 16 Q8 28 0 30 Q-8 28 -16 16 Q-26 -8 0 -26 Z", c)}${L("M0 -18 V44 M0 4 L10 -4 M0 4 L-10 -4 M0 18 L10 10 M0 18 L-10 10", v, 3)}`;
const blossom = [[-70, -60], [-40, -100], [-10, -60], [10, -118], [46, -96], [70, -50], [30, -50], [-50, -24], [0, -20], [84, -26]].map(([x, y]) => G(x, y, 0.7, flower("#fff", "#f2869c"))).join("");
const fallen = [[60, 316, 40], [120, 334, -30], [170, 306, 80], [300, 330, 20], [352, 308, -60], [410, 332, 100], [446, 300, 10]];
const snowman = `${C(0, 56, 58, "#fff", 'stroke="#c4d8e8" stroke-width="3"')}${C(0, -30, 42, "#fff", 'stroke="#c4d8e8" stroke-width="3"')}${C(-14, -40, 5, "#2a2f3a")}${C(14, -40, 5, "#2a2f3a")}${P("M0 -32 L38 -22 L0 -20 Z", "#f28a2e")}${L("M-16 -12 Q0 0 16 -12", "#2a2f3a", 4)}${R(-46, -4, 92, 17, "#d8402b", 8)}${R(16, 2, 18, 46, "#d8402b", 6)}${C(0, 46, 5, "#2a2f3a")}${C(0, 72, 5, "#2a2f3a")}${R(-46, -74, 92, 10, "#2a2f3a", 5)}${R(-28, -120, 56, 50, "#2a2f3a", 4)}${R(-28, -86, 56, 11, "#d8402b")}${L("M-54 40 L-104 6 M-90 16 L-96 -6 M54 40 L104 6 M90 16 L96 -6", "#7a5033", 7)}`;
const SEASON = {
  primavera: `${R(0, 0, 480, 360, "#cdeaf7")}${G(402, 70, 1, sun(28))}${G(90, 70, 0.8, cloud())}${P("M0 268 Q120 240 240 262 T480 254 V360 H0 Z", "#9fd07a")}${G(240, 152, 1, trunk + crown("#f7b6c8", "#f291ab") + blossom)}${[[50, 290, "#d8574a"], [104, 306, "#f2b632"], [156, 292, "#8e6bc0"], [326, 298, "#f2b632"], [376, 286, "#d8574a"], [430, 304, "#8e6bc0"]].map(([x, y, c]) => G(x, y, 1, stalk(c))).join("")}`,
  verano: `${R(0, 0, 480, 360, "#9fdcf5")}${G(396, 78, 1, sun(44))}${P("M0 268 Q120 240 240 262 T480 254 V360 H0 Z", "#e6cf6c")}${G(210, 152, 1, trunk + crown("#4f9f4a", "#3b8439"))}${scatter(C(0, 0, 9, "#e2483a"), [[150, 100], [196, 62], [240, 112], [176, 140], [262, 84], [214, 130]])}`,
  otono: `${R(0, 0, 480, 360, "#e3dccb")}${G(96, 66, 0.9, cloud("#b9bec4"))}${G(390, 60, 0.8, cloud("#c8ccd0"))}${P("M0 268 Q120 240 240 262 T480 254 V360 H0 Z", "#c9a45e")}${G(240, 152, 1, trunk + crown("#e58a2c", "#c9581f"))}${fallen.map(([x, y, a], i) => G(x, y, 0.5, leaf(i % 2 ? "#d8572a" : "#e8a02e"), a)).join("")}${G(380, 170, 0.5, leaf("#d8572a"), 40)}${G(96, 190, 0.5, leaf("#e8a02e"), -50)}`,
  invierno: `${R(0, 0, 480, 360, "#a9c4dc")}${P("M0 268 Q120 240 240 262 T480 254 V360 H0 Z", "#f4f9fd")}${G(190, 152, 1, trunk + L("M-60 -30 L-10 8 M-3 -60 H7 M56 -38 L16 -2", "#fff", 8) + L("M-40 -8 L-70 0 M34 -16 L66 -4 M2 -30 L-22 -56 M6 -30 L28 -58", "#7a5033", 6))}${G(370, 244, 0.75, snowman)}${scatter(flake, SNOW)}`,
};
const mini = (k, x, y, name, months) => `<svg x="${x}" y="${y}" width="236" height="176" viewBox="0 0 480 360">${SEASON[k]}</svg>${R(x, y + 98, 236, 78, "#fff", 0, 'opacity=".92"')}${T(x + 118, y + 122, name, 24, "#b5381f")}${T(x + 118, y + 145, months[0], 18)}${T(x + 118, y + 166, months[1], 18)}`;

// Hotel: six windows, 3 x 2.
const note = (x, y, s, c) => G(x, y, s, `${L("M-12 22 V-22 L18 -30 V14", c, 6)}<ellipse cx="-20" cy="24" rx="10" ry="8" fill="${c}"/><ellipse cx="10" cy="16" rx="10" ry="8" fill="${c}"/>`);
const guitar = `${L("M20 -14 L96 -58", "#5b3620", 12)}${P("M-44 10 Q-60 46 -24 54 Q2 58 12 34 Q40 26 34 0 Q26 -22 4 -10 Q-34 -22 -44 10 Z", "#d08a3a", 'stroke="#8f5a1e" stroke-width="4"')}${C(4, 14, 10, "#4a2a16")}`;
const inside = [
  ["#4a5a8c", `${R(14, 30, 112, 100, "#8a5a3c", 8)}${R(34, 42, 72, 40, "#fff", 10)}${person(70, 66, 0.36, { hair: "#c98f3a", style: "curly" })}${R(52, 58, 36, 8, "#efbb97")}${L("M58 62 q5 4 10 0 M73 62 q5 4 10 0", "#5b3b24", 2.5)}${R(8, 86, 124, 60, "#e0a93a", 8)}${R(8, 82, 124, 12, "#fff", 6)}${T(112, 34, "z", 22, "#fff")}${T(126, 20, "z", 16, "#fff")}`],
  ["#f6e7cf", `${person(70, 50, 0.52, { hair: "#7a3f22", style: "bob", shirt: "#3f9a86", glasses: true })}${P("M22 88 Q48 78 70 92 Q92 78 118 88 V134 Q92 124 70 138 Q48 124 22 134 Z", "#fff", 'stroke="#3b78c2" stroke-width="5"')}${L("M70 92 V136 M34 100 H58 M34 112 H58 M82 100 H106 M82 112 H106", "#9fb0bf", 3)}`],
  ["#fbe0c9", `${person(70, 48, 0.52, { hair: "#8b8b8b", old: true, moustache: true, shirt: "#3b78c2" })}${R(0, 118, 140, 28, "#a86f43")}<ellipse cx="70" cy="116" rx="42" ry="11" fill="#fff" stroke="#c9c9c9" stroke-width="2"/><ellipse cx="70" cy="112" rx="28" ry="8" fill="#f2b632"/>${C(60, 110, 4, "#e2483a")}${C(76, 112, 4, "#4f9a4a")}${L("M104 96 L88 80", "#8a8f98", 5)}${C(108, 100, 9, "#efbb97")}`],
  ["#e8dff2", `${person(66, 46, 0.52, { hair: "#2b1d17", shirt: "#c0533b", beard: true })}${G(66, 104, 0.75, guitar)}${note(24, 26, 0.5, "#8e6bc0")}`],
  ["#d9f0ea", `${L("M50 78 Q18 60 20 26 M90 78 Q122 60 120 26", "#d8402b", 14)}${C(20, 22, 8, "#efbb97")}${C(120, 22, 8, "#efbb97")}${person(70, 42, 0.44, { hair: "#1f1a18", style: "bun", shirt: "#d8402b" })}${P("M44 104 H96 L122 146 H18 Z", "#d8402b")}${note(40, 122, 0.01, "#fff")}${note(104, 60, 0.01, "#fff")}${note(18, 66, 0.42, "#3b78c2")}${note(124, 74, 0.42, "#8e6bc0")}`],
  ["#e6eedc", `${person(70, 46, 0.52, { hair: "#e0b050", style: "long", shirt: "#8e6bc0" })}${R(0, 116, 140, 30, "#a86f43")}${P("M36 108 L92 102 L98 132 L40 136 Z", "#fff", 'stroke="#c9c9c9" stroke-width="2"')}${L("M46 116 L74 113 M48 124 L70 122", "#5f8cc4", 3)}${L("M84 118 L100 92", "#f2a02e", 6)}${C(98, 104, 9, "#efbb97")}`],
];
const hotel = `${R(0, 0, 480, 360, "#e2b48a")}${inside.map(([bg, one], i) => { const x = 12 + (i % 3) * 156, y = 14 + Math.floor(i / 3) * 172; return `<svg x="${x}" y="${y}" width="144" height="150" viewBox="0 0 140 146">${R(0, 0, 140, 146, bg)}${one}</svg>${R(x, y, 144, 150, "none", 4, 'stroke="#fff" stroke-width="7"')}${R(x - 6, y + 150, 156, 10, "#a8683c", 3)}${C(x + 12, y + 14, 15, "#c9302c", 'stroke="#fff" stroke-width="3"')}${T(x + 12, y + 20.5, i + 1, 19, "#fff")}`; }).join("")}`;

// Outdoors.
const street = (sky, ground, extra = "") => `${R(0, 0, 480, 360, sky)}${house(20, 150, 100, "#f3dcb8", "#b5583a")}${house(360, 150, 100, "#e6c9d6", "#8a5a70")}${extra}${R(0, 296, 480, 64, ground)}`;
const umbrella = (x, y, s, c = "#d8402b") => G(x, y, s, `${L("M0 -60 V78 Q0 92 14 90", "#5b3b24", 7)}${P("M-100 0 Q-96 -84 0 -88 Q96 -84 100 0 Q84 -16 66 0 Q50 -16 33 0 Q16 -16 0 0 Q-16 -16 -33 0 Q-50 -16 -66 0 Q-84 -16 -100 0 Z", c)}${L("M-33 0 Q-28 -60 0 -88 Q28 -60 33 0", "#8f2416", 3)}`);
const thermo = (deg, bg, c) => { const h = 34 + (deg + 10) * 3.6; return `${R(0, 0, 480, 360, bg)}${R(130, 22, 64, 260, "#fff", 32, 'stroke="#9fb0bf" stroke-width="6"')}${C(162, 292, 48, "#fff", 'stroke="#9fb0bf" stroke-width="6"')}${R(134, 240, 56, 40, "#fff")}${C(162, 292, 34, c)}${R(149, 270 - h, 26, h + 20, c, 13)}${[0, 1, 2, 3, 4, 5].map((i) => L(`M204 ${54 + i * 38} h${i % 2 ? 12 : 22}`, "#7d8c99", 5)).join("")}<text x="338" y="200" text-anchor="middle" ${sans} font-weight="700" font-size="76" fill="${c}">${deg < 0 ? "−" + -deg : deg}°</text>`; };

// Spain, big. [lon, lat] → picture.
const SPAIN = "-8.8,41.9 -9.2,43.1 -8,43.7 -4,43.4 -1.8,43.4 .7,42.7 3.2,42.4 3.1,41.8 .9,41 -.3,39.5 .2,38.7 -.8,37.7 -2.1,36.8 -4.4,36.7 -5.6,36 -6.4,36.8 -7.4,37.2 -7.3,38.3 -7,39.7 -6.6,41.9";
const PORTUGAL = "-8.8,41.9 -8.7,41 -9.5,38.8 -8.8,38.5 -8.9,37 -7.4,37.2 -7.3,38.3 -7,39.7 -6.6,41.9";
const FRANCE = "-1.8,43.4 .7,42.7 3.2,42.4 3.1,43.2 6,43 6,46 -1.2,46 -1.4,44";
const es = ([lo, la]) => [30 + (lo + 9.6) * 32, 34 + (43.9 - la) * 40];
const shape = (s, c) => P("M" + s.split(" ").map((p) => es(p.split(",").map(Number)).map((n) => n.toFixed(1)).join(" ")).join(" L") + "Z", c);
const spain = `${R(0, 0, 480, 360, "#cbe6f4")}${shape(FRANCE, "#cfd6da")}${shape(PORTUGAL, "#cfd6da")}${shape(SPAIN, "#f6d9a0")}${[[422, 200, 9], [444, 190, 6], [402, 222, 6]].map(([x, y, r]) => C(x, y, r, "#f6d9a0")).join("")}`;
const sign = {
  sol: sun(24), nube: cloud("#fff") + L("M-50 29 H56", "#b9c6d0", 2), viento: `${C(0, 6, 44, "#6fa9c9")}${G(-2, 0, 0.55, wind())}`,
  lluvia: cloud("#8fa3b5") + scatter(drop(), [[-28, 46], [0, 50], [28, 46]]), nieve: `${cloud("#8fa3b5")}${scatter(L("M-7 0 H7 M-4 -6 L4 6 M4 -6 L-4 6", "#3a8cc8", 3), [[-28, 46], [0, 50], [28, 46]])}`,
  tormenta: `${cloud("#66717f")}${G(0, 36, 0.8, bolt)}`,
};
const city = (x, y, s, k, t, dy = 40) => `${G(x, y, s, sign[k])}${label(x, y + dy, t, 16)}`;

const tick = L("M-14 0 L-4 12 L18 -14", "#3f9a4f", 8), cross = L("M-12 -12 L12 12 M12 -12 L-12 12", "#d8402b", 8);
const icons = {
  museo: `${P("M-40 -14 L0 -34 L40 -14 Z", "#d8b98a")}${[-28, -9, 10, 28].map((x) => R(x - 5, -12, 9, 32, "#e8d3ad")).join("")}${R(-42, 20, 84, 8, "#c9a46a")}`,
  paella: `${L("M-48 -4 H48", "#2a2f3a", 9)}<ellipse cx="0" cy="0" rx="38" ry="20" fill="#2a2f3a"/><ellipse cx="0" cy="-3" rx="32" ry="15" fill="#f2b632"/>${C(-12, -5, 5, "#e2483a")}${C(10, -2, 5, "#e2483a")}${C(0, 3, 4, "#4f9a4a")}`,
  foto: `${R(-36, -20, 72, 46, "#3a4250", 8)}${R(-14, -30, 28, 14, "#3a4250", 4)}${C(0, 3, 17, "#dfe8ef")}${C(0, 3, 10, "#3b78c2")}${C(26, -10, 4, "#f9c22e")}`,
  postal: `${R(-40, -24, 80, 50, "#fff", 4, 'stroke="#9fb0bf" stroke-width="3"')}${R(18, -18, 16, 18, "#d8402b")}${L("M-32 -8 H4 M-32 4 H4 M-32 15 H-6 M10 10 H32", "#9fb0bf", 3)}`,
  bolsa: `${P("M-28 -10 H28 L34 32 H-34 Z", "#c94f86")}${L("M-14 -8 Q-14 -32 0 -32 Q14 -32 14 -8", "#8a2f5a", 5)}`,
};
const phone = (x, y, a) => G(x, y, 1, R(-9, -18, 18, 36, "#2a2f3a", 4), a);
const hill = (c, y = 270) => P(`M0 ${y} Q120 ${y - 24} 240 ${y - 2} T480 ${y - 10} V360 H0 Z`, c);
const chocolate = `${P("M150 170 H290 L280 262 Q276 286 250 286 H190 Q164 286 160 262 Z", "#fff", 'stroke="#d9c7b5" stroke-width="3"')}${L("M288 190 Q330 188 322 226 Q316 250 282 246", "#fff", 14)}<ellipse cx="220" cy="172" rx="70" ry="15" fill="#fff" stroke="#d9c7b5" stroke-width="3"/><ellipse cx="220" cy="172" rx="58" ry="10" fill="#4f2a16"/>${L("M196 146 q-12 -20 4 -38 M226 142 q-12 -20 4 -40 M254 146 q-10 -18 4 -34", "#fff", 6, 'opacity=".9"')}<ellipse cx="220" cy="294" rx="104" ry="14" fill="#f7f7f5" stroke="#d9c7b5" stroke-width="3"/>`;
const churro = `${L("M0 0 L92 -46", "#b9752e", 24)}${L("M0 0 L92 -46", "#e0a052", 17)}${L("M6 -8 L88 -49 M4 5 L94 -40", "#b9752e", 2.5)}`;
const chestnut = `${P("M0 -30 Q34 -20 32 8 Q26 28 0 28 Q-26 28 -32 8 Q-34 -20 0 -30 Z", "#7a3f1c")}${P("M-26 14 Q0 6 26 14 Q18 28 0 28 Q-18 28 -26 14 Z", "#d9b58a")}${L("M-14 -10 Q-20 -2 -18 6", "#b06a3a", 5)}`;
const roll = `<ellipse cx="0" cy="0" rx="48" ry="21" fill="#a9a23c"/><ellipse cx="0" cy="-4" rx="42" ry="15" fill="#c3bb55"/>${L("M-30 -8 Q0 -18 30 -6 M-34 2 Q0 -6 34 4", "#8d8630", 3)}`;
const ABRIGO = ["abrigo", "#a9713f", "#855427"], ABRIGO_P = ["abrigo", "#b04a6a", "#85304d"], CHAQ = ["chaqueta", "#d8574a", "#a83a30"], CAMISETA = ["camiseta", "#f2b632", "#d99a1c"], VESTIDO = ["vestido", "#d8402b", "#a82a1c"];
const degrees = (t) => `${R(356, 14, 110, 56, "#fff", 28, 'stroke="#d9c7b5" stroke-width="2.5"')}${T(411, 53, t, 32, "#b5381f")}`;
const block = (x, y, w, h, c, lit = "#cfe0ec") => `${R(x, y, w, h, c)}${Array.from({ length: Math.floor((h - 20) / 34) * 3 }, (_, i) => R(x + 10 + (i % 3) * ((w - 14) / 3), y + 14 + Math.floor(i / 3) * 34, (w - 40) / 3, 20, lit, 2)).join("")}`;

export default {
  ...Object.fromEntries(Object.entries(SEASON).map(([k, v]) => [`estacion-${k}`, v])),
  "estaciones-ano": `${R(0, 0, 480, 360, "#fff")}${mini("primavera", 0, 0, "la primavera", ["marzo · abril","mayo"])}${mini("verano", 244, 0, "el verano", ["junio · julio","agosto"])}${mini("otono", 0, 184, "el otoño", ["septiembre · octubre","noviembre"])}${mini("invierno", 244, 184, "el invierno", ["diciembre · enero","febrero"])}`,
  "cosa-flor": `${R(0, 0, 480, 360, "#dff0e4")}${G(240, 140, 5, `${L("M0 0 V38 M0 28 Q14 26 16 14", "#4f9a4a", 4)}${flower("#e2587a")}`)}`,
  "cosa-hoja": `${R(0, 0, 480, 360, "#f7ecd6")}${G(236, 172, 4.4, leaf("#e07a2a"), 24)}`,
  "cosa-muneco": `${R(0, 0, 480, 360, "#a9c4dc")}${hill("#f4f9fd", 280)}${G(240, 196, 1.3, snowman)}${scatter(flake, [[50, 60], [110, 140], [60, 220], [400, 60], [430, 150], [380, 220]])}`,

  "gerundio-ahora": `${R(0, 0, 240, 360, "#f6e7cf")}${R(240, 0, 240, 360, "#dfeaf2")}${R(237, 0, 6, 360, "#fff")}${R(0, 326, 480, 34, "#b98a5c")}${paula(112, 190, 0.8)}${phone(160, 196, 8)}${C(166, 204, 13, "#efbb97")}${martin(362, 190, 0.8)}${phone(410, 196, 8)}${C(416, 204, 13, "#e9b48f")}${P("M304 278 Q334 266 362 282 Q390 266 420 278 V332 Q390 320 362 336 Q334 320 304 332 Z", "#fff", 'stroke="#3b78c2" stroke-width="6"')}${bubble(6, 14, 268, "¿Qué estás haciendo?", 21, "left", { x: 110, y: 104 })}${bubble(286, 48, 184, "Estoy leyendo", 23, "left", { x: 362, y: 110 })}`,
  "gerundio-hotel": hotel,

  "tiempo-sol": `${street("#aee0f5", "#d9c9a8", G(240, 92, 1, sun(48)))}${figure(paula, 170, 176, 0.36, { top: VESTIDO, shades: true })}${chica(300, 344, 0.42)}`,
  "tiempo-nublado": `${street("#c3cdd6", "#b9b4aa", [[90, 60, 1.2, "#a9b4be"], [230, 80, 1.6, "#eef1f4"], [380, 58, 1.3, "#dfe5ea"]].map(([x, y, s, c]) => G(x, y, s, cloud(c))).join(""))}${figure(paula, 240, 180, 0.36, { top: ["camisa", "#8fb4e3", "#6f97cc"] })}`,
  "tiempo-lluvia": `${street("#9fb0bf", "#7f8d99", [[90, 50, 1.3], [240, 40, 1.5], [390, 52, 1.3]].map(([x, y, s]) => G(x, y, s, cloud("#6f7f8e"))).join(""))}${scatter(drop("#e4f2fb"), RAIN)}${figure(martin, 240, 192, 0.34, { top: ABRIGO })}${umbrella(276, 176, 0.9)}<ellipse cx="120" cy="336" rx="60" ry="9" fill="#b9d3e6"/><ellipse cx="380" cy="342" rx="50" ry="8" fill="#b9d3e6"/>`,
  "tiempo-nieve": `${street("#9db7cd", "#f4f9fd", P("M12 154 L70 100 L128 154 Z", "#fff") + P("M352 154 L410 100 L468 154 Z", "#fff"))}${G(180, 262, 0.62, snowman)}${figure(paula, 300, 186, 0.36, { top: ABRIGO_P, scarf: true })}${scatter(flake, SNOW)}`,
  "tiempo-viento": `${R(0, 0, 480, 360, "#a8cfe0")}${hill("#9cc07a", 290)}<g transform="translate(350 300) skewX(-18)">${G(0, -120, 0.9, trunk + crown("#6aa84f", "#4f8a3a"))}</g>${G(110, 80, 1.1, wind())}${G(250, 200, 1, wind())}${G(230, 80, 0.5, leaf("#6aa84f", "#3b6a2a"), 70)}${G(150, 150, 0.5, leaf("#6aa84f", "#3b6a2a"), 20)}${figure(martin, 130, 186, 0.36, { top: CHAQ })}${G(210, 150, 1, P("M-24 8 Q-26 -20 0 -22 Q24 -20 24 6 Z M-4 8 Q20 0 38 10 Q40 16 32 16 Z", "#2f86c9"), 24)}`,
  "tiempo-tormenta": `${street("#4d5a70", "#3f4a5a", [[90, 56, 1.3], [240, 48, 1.7], [390, 58, 1.3]].map(([x, y, s]) => G(x, y, s, cloud("#2f3947"))).join(""))}${G(170, 160, 1.8, bolt)}${G(322, 150, 1.4, bolt)}${scatter(drop("#b9d3e6"), RAIN)}`,
  "tiempo-niebla": `${street("#c9d0d4", "#b3b9bc")}${figure(martin, 240, 180, 0.36, { top: ABRIGO })}${[[0, 120, 0.6], [40, 166, 0.75], [-30, 212, 0.75], [20, 258, 0.8], [-10, 304, 0.75]].map(([x, y, o]) => R(x, y, 480, 32, "#f1f4f5", 16, `opacity="${o}"`)).join("")}`,
  "termometro-35": thermo(35, "#fde3cf", "#d8402b"), "termometro-20": thermo(20, "#e6f2d9", "#4f9a4a"), "termometro-5": thermo(5, "#dbe8f3", "#3b78c2"), "termometro-menos-5": thermo(-5, "#cfdcec", "#2e4a9a"),
  "tiempo-mapa": `${spain}${city(74, 58, 0.5, "viento", "A Coruña", 38)}${city(236, 58, 0.55, "lluvia", "Bilbao", 48)}${city(394, 118, 0.55, "nube", "Barcelona", 34)}${city(220, 152, 0.7, "sol", "Madrid", 48)}${city(140, 262, 0.55, "tormenta", "Sevilla", 50)}${city(262, 250, 0.55, "nieve", "Sierra Nevada", 50)}`,

  "perfecto-hoy": `${R(0, 0, 480, 360, "#e3ecf5")}${R(0, 300, 480, 60, "#c9a67c")}${G(240, 150, 1.4, icons.museo)}${paula(110, 200, 0.85)}${martin(370, 200, 0.85)}${bubble(10, 12, 262, "¿Qué has hecho hoy?", 22, "left", { x: 112, y: 112 })}${bubble(196, 74, 276, "He visitado el museo", 24, "right", { x: 372, y: 142 })}`,
  "perfecto-lista": `${R(0, 0, 480, 360, "#dfeaf2")}${paula(112, 176, 0.92)}${R(222, 14, 246, 332, "#fffdf6", 14, 'stroke="#d9c7b5" stroke-width="3"')}${[["museo", 1], ["paella", 1], ["foto", 1], ["postal", 0], ["bolsa", 0]].map(([k, ok], i) => `${G(300, 52 + i * 64, 0.8, icons[k])}${R(386, 30 + i * 64, 44, 44, "#fff", 8, 'stroke="#9fb0bf" stroke-width="3"')}${G(408, 52 + i * 64, 0.9, ok ? tick : cross)}`).join("")}`,
  "perfecto-comido": `${R(0, 0, 480, 360, "#fde2c4")}${martin(240, 130, 0.95, { mood: "happy" })}${R(0, 280, 480, 80, "#a86f43")}${G(240, 290, 2.1, `${L("M-52 0 H52", "#2a2f3a", 9)}<ellipse rx="40" ry="17" fill="#2a2f3a"/><ellipse cy="-2" rx="34" ry="12" fill="#5a6472"/>${C(-10, 0, 2, "#f2b632")}${C(8, -4, 1.6, "#f2b632")}${C(14, 3, 1.6, "#4f9a4a")}`)}`,
  "perfecto-roto": `${R(0, 0, 480, 360, "#f3e6d6")}${R(0, 290, 480, 70, "#c99a6a")}${R(60, 150, 170, 16, "#8a5a3c", 4)}${R(76, 166, 14, 130, "#8a5a3c")}${R(200, 166, 14, 130, "#8a5a3c")}${chica(140, 152, 0.44)}${G(334, 300, 1.1, `${P("M-60 20 L-46 -26 L-20 -8 L-10 24 Z", "#3b78c2")}${P("M0 26 L10 -34 L34 -20 L46 26 Z", "#4f8ed8")}${P("M56 26 L64 2 L84 24 Z", "#3b78c2")}${P("M-84 28 L-74 10 L-64 28 Z", "#4f8ed8")}<ellipse cx="0" cy="34" rx="90" ry="9" fill="#a9d3ee" opacity=".8"/>`)}${G(330, 262, 0.9, stalk("#e2587a", 60), 70)}${G(384, 280, 0.9, stalk("#f2b632", 50), 110)}${L("M250 140 Q300 150 322 216 M322 216 l-16 -12 M322 216 l6 -20", "#d8574a", 6, 'stroke-dasharray="2 12"')}`,
  "perfecto-dicho": `${R(0, 0, 480, 360, "#eaf1df")}${R(0, 310, 480, 50, "#c9a67c")}${martin(130, 190, 0.9, { arm: "wave" })}${chica(370, 330, 0.72)}${bubble(150, 22, 190, "¡Hola, Chica!", 24, "left", { x: 160, y: 112 })}`,

  "invierno-bucarest": `${R(0, 0, 480, 360, "#a9bdd1")}${block(16, 90, 110, 210, "#c98f6a")}${block(136, 40, 120, 260, "#b9a08c")}${block(360, 110, 106, 190, "#c9b08a")}${[[16, 90, 110], [136, 40, 120], [360, 110, 106]].map(([x, y, w]) => R(x - 4, y - 10, w + 8, 16, "#fff", 8)).join("")}${R(0, 290, 480, 70, "#f4f9fd")}${figure(paula, 238, 176, 0.38, { top: ABRIGO_P, scarf: true })}${figure(martin, 324, 172, 0.38, { top: ABRIGO, scarf: true })}${scatter(flake, SNOW)}${degrees("−3°")}`,
  "invierno-madrid": `${R(0, 0, 480, 360, "#b9e2f5")}${G(84, 66, 0.8, sun(30))}${block(20, 130, 120, 170, "#e3b48a")}${block(340, 120, 124, 180, "#d99a78")}${R(0, 290, 480, 70, "#d6c8b0")}${figure(paula, 190, 160, 0.42, { top: ABRIGO_P, scarf: true })}${figure(martin, 290, 156, 0.42, { top: CHAQ })}${degrees("9°")}`,
  "invierno-norte": `${R(0, 0, 480, 360, "#a9b8c4")}${P("M-20 250 L110 130 L230 240 L350 120 L500 250 V360 H-20 Z", "#5f9a5a")}${hill("#7db866", 292)}${[[90, 50, 1.2], [240, 44, 1.4]].map(([x, y, s]) => G(x, y, s, cloud("#74848f"))).join("")}${scatter(drop("#e4f2fb"), RAIN)}${figure(paula, 230, 206, 0.32, { top: CHAQ })}${umbrella(262, 192, 0.84, "#3b78c2")}${degrees("12°")}`,
  "invierno-canarias": `${R(0, 0, 480, 360, "#a5def5")}${G(90, 76, 1, sun(38))}${P("M250 180 L350 70 L470 180 Z", "#9a7a66")}${R(0, 176, 480, 84, "#35a3cf")}${L("M30 204 q12 -9 24 0 t24 0 M220 222 q12 -9 24 0 t24 0 M400 204 q12 -9 24 0 t24 0", "#fff", 4)}${P("M0 254 Q120 240 240 254 T480 250 V360 H0 Z", "#f3d9a0")}${figure(paula, 170, 156, 0.42, { top: VESTIDO, shades: true })}${figure(martin, 310, 152, 0.42, { top: CAMISETA, cap: true, shoes: "zapatillas", shades: true })}${degrees("21°")}`,
  "invierno-esqui": `${R(0, 0, 480, 360, "#a5d3ee")}${G(70, 66, 0.8, sun(30))}${P("M-20 250 L120 90 L240 220 L350 70 L500 230 V360 H-20 Z", "#8aaecb")}${P("M120 90 L84 131 L112 124 L128 140 L156 129 Z M350 70 L310 124 L340 116 L362 134 L396 119 Z", "#fff")}${P("M0 230 Q220 240 480 330 V360 H0 Z", "#f4f9fd")}<g transform="rotate(10 240 280)">${L("M120 322 H352 Q370 320 374 310", "#d8402b", 9)}${figure(martin, 236, 122, 0.45, { top: ["jersey", "#3f8f6b", "#2b6b4e"], scarf: true })}${L("M186 226 L150 330 M286 226 L322 330", "#4a5260", 5)}</g>`,
  "invierno-chocolate": `${R(0, 0, 480, 360, "#f6e0c6")}${R(0, 270, 480, 90, "#a86f43")}${chocolate}${G(340, 300, 1, churro)}${G(352, 326, 1, churro)}`,
  "invierno-castanas": `${R(0, 0, 480, 360, "#e3dccb")}${R(0, 290, 480, 70, "#a86f43")}${P("M120 130 L360 130 L280 326 H200 Z", "#f3ead6", 'stroke="#c9b48f" stroke-width="4" stroke-linejoin="round"')}${L("M150 180 H330 M170 230 H312", "#d9c9a8", 4)}${[[160, 116], [216, 104], [272, 108], [322, 118], [188, 76], [246, 66], [300, 80]].map(([x, y], i) => G(x, y, 1, chestnut, i * 25 - 60)).join("")}${G(400, 306, 0.9, chestnut)}${G(74, 312, 0.9, chestnut, 30)}`,
  "invierno-sarmale": `${R(0, 0, 480, 360, "#f3dcd0")}${R(0, 250, 480, 110, "#a86f43")}<ellipse cx="240" cy="250" rx="180" ry="62" fill="#fff" stroke="#d9c7b5" stroke-width="4"/><ellipse cx="240" cy="246" rx="146" ry="46" fill="#e8b08a"/>${G(176, 240, 1, roll, -8)}${G(290, 252, 1, roll, 10)}${G(236, 212, 1, roll)}<ellipse cx="350" cy="214" rx="38" ry="18" fill="#fff"/>${P("M322 214 Q350 188 378 214 Z", "#f7f7f5")}${L("M190 160 q-12 -20 4 -38 M240 150 q-12 -20 4 -40 M290 160 q-10 -18 4 -34", "#fff", 7)}`,
  "invierno-mapa": `${spain}${R(10, 262, 128, 88, "#dff0f8", 12, 'stroke="#fff" stroke-width="4"')}${[[30, 322, 8], [50, 318, 9], [70, 326, 9], [92, 314, 6], [106, 300, 8]].map(([x, y, r]) => C(x, y, r, "#f6d9a0")).join("")}${[["Canarias", 74, 278, "21°"], ["Bilbao", 236, 60, "12°"], ["Madrid", 220, 160, "9°"], ["Sevilla", 180, 256, "16°"], ["Sierra Nevada", 296, 270, "−2°"]].map(([n, x, y, d]) => `${label(x, y, n, 15)}${T(x + (n === "Canarias" ? 6 : 0), y + 42, d, 30, "#b5381f")}`).join("")}`,
  "invierno-tarde": `${["Bucarest", "Madrid"].map((n, i) => { const x = i * 242; return `<svg x="${x}" y="0" width="238" height="360" viewBox="0 0 238 360">${R(0, 0, 238, 360, "#e58a5a")}${R(0, 0, 238, 90, "#6a5a8c", 0, 'opacity=".75"')}${C(119, 232, 42, "#f9c22e")}${i ? block(10, 190, 66, 110, "#7a4a4a", "#f9d98a") + block(160, 170, 70, 130, "#6a4048", "#f9d98a") : block(6, 160, 66, 140, "#4a4a66", "#f9d98a") + block(164, 180, 68, 120, "#55506c", "#f9d98a")}${R(0, 270, 238, 90, i ? "#8a6a5a" : "#dfe6f0")}${R(38, 66, 162, 72, "#1f2a38", 12, 'stroke="#fff" stroke-width="4"')}<text x="119" y="119" text-anchor="middle" ${sans} font-weight="700" font-size="48" fill="#8ff0a8">${i ? "17:50" : "16:40"}</text>${label(119, 322, n, 26)}</svg>`; }).join("")}`,
};
