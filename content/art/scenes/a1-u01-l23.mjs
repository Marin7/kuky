// A1 · Unit 1 · Lesson 23 (los grados de comparación). No words except names of hotels, prices, ages and speeds:
// comparar-<x> = two things side by side (altura, camarero = same height, maletas, velocidad, casa-hotel, precio, precio-igual, edad, edad-abuelos, hoteles);
// tres-altura (Martin's prima, Paula, Martin), tres-velocidad (bike 20, train 300, plane 900), tres-hoteles (Sol 50 € 3 stars small, Mar 85 € 1 star, Luna 200 € 5 stars big);
// isimo-<x> = one thing that is very, very… (alto, caro, grande, pequena).
import { paula, martin, person, sans, sunRays } from "../kit.mjs";
import { THINGS, suitcase } from "./a1-u01.mjs";
import { T as FOOD } from "./a1-u01-l13.mjs";

const R = (x, y, w, h, f, r = 0, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${more}/>`;
const put = (thing, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${thing}</g>`;
const txt = (x, y, t, size, fill = "#2b2b2b") => `<text x="${x}" y="${y}" text-anchor="middle" ${sans} font-weight="700" font-size="${size}" fill="${fill}">${t}</text>`;
const floor = (wall, ground, y = 290) => `${R(0, 0, 480, 360, wall)}${R(0, y, 480, 360 - y, ground)}${R(0, y - 5, 480, 7, "#fff")}`;
const street = (sky = "#cfe8f6") => `${R(0, 0, 480, 360, sky)}${R(0, 280, 480, 80, "#c9ced4")}`;
const label = (x, y, t, w = 110, size = 30, c = "#2f4a63") => `${R(x - w / 2, y - 23, w, 46, "#fff", 12, `stroke="${c}" stroke-width="4"`)}${txt(x, y + size * 0.36, t, size, c)}`;

// A whole person standing on `ground`; hy says how tall.
const whole = (draw, x, hy, s, ground, trousers) => {
  const top = hy + 200 * s, w = 62 * s;
  const leg = (dx) => `${R(x + dx - w / 2, top - 4, w, ground - top - 6 * s + 4, trousers)}<path d="M${x + dx - w / 2 - 6 * s} ${ground} v${-10 * s} q${w / 2} ${-22 * s} ${w + 12 * s} 0 v${10 * s} Z" fill="#33383f"/>`;
  return leg(-42 * s) + leg(42 * s) + draw(x, hy, s);
};
const line = (y, x1, x2, c) => `<path d="M${x1} ${y} H${x2}" stroke="${c}" stroke-width="5" stroke-dasharray="12 9" stroke-linecap="round"/>`;
const PRIMA = { hair: "#c98a3a", style: "long", shirt: "#e77f9b" };
const WAITER = { hair: "#4a3324", style: "short", moustache: true, shirt: "#ffffff" };
const waiter = (x, y, s) => `${person(x, y, s, WAITER)}<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 112 l-24 -12 v24 Z M0 112 l24 -12 v24 Z" fill="#c9483a"/></g>`;
const M = "#3d4f6b", P = "#6b5a8c";

const bike = (x, y, s) => put(`${[-62, 62].map((d) => `<circle cx="${d}" cy="0" r="38" fill="none" stroke="#33383f" stroke-width="8"/><path d="M${d - 38} 0 H${d + 38} M${d} -38 V38" stroke="#8b959f" stroke-width="2"/>`).join("")}
  <path d="M-62 0 L-30 -56 H38 L-6 2 Z M-6 2 L-34 -66 M62 0 L34 -76" stroke="#d8402b" stroke-width="8" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="M-50 -68 H-20 M34 -76 h20" stroke="#33383f" stroke-width="10" stroke-linecap="round"/>`, x, y, s);
const train = (x, y, s) => put(`<path d="M-120 -60 H40 Q100 -54 124 10 Q130 40 104 42 H-120 Z" fill="#fff" stroke="#8a9bab" stroke-width="4"/><path d="M-120 14 H126 Q128 40 104 42 H-120 Z" fill="#c9483a"/><path d="M50 -42 Q88 -34 104 -4 H50 Z" fill="#6db3dc"/>
  <g fill="#6db3dc">${[-106, -56, -6].map((d) => `<rect x="${d}" y="-42" width="36" height="34" rx="6"/>`).join("")}</g><g fill="#33383f">${[-84, -46, 44, 82].map((d) => `<circle cx="${d}" cy="46" r="12"/>`).join("")}</g>`, x, y, s);
const wind = (x, y) => `<path d="M${x} ${y} h-34 M${x - 8} ${y + 18} h-46 M${x} ${y + 36} h-28" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`;

const star = (x, y, r, on) => `<path d="M${Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5, k = i % 2 ? r * 0.45 : r; return `${(x + k * Math.sin(a)).toFixed(1)} ${(y - k * Math.cos(a)).toFixed(1)}`; }).join(" L")} Z" fill="${on ? "#f5b021" : "#fff"}" stroke="${on ? "#c98d14" : "#a9b2ba"}" stroke-width="2" stroke-linejoin="round"/>`;
const rate = (x, y, n, r = 12) => Array.from({ length: 5 }, (_, i) => star(x + (i - 2) * r * 2.1, y, r, i < n)).join("");
// A hotel with its name; `cols` windows per floor.
const hotel = (x, w, h, ground, color, name, cols, size = 26) => {
  const y = ground - h, step = w / cols, floors = Math.floor((h - 92) / 34);
  return `${R(x - w / 2, y, w, h, color, 4)}${R(x - w / 2 - 6, y - 8, w + 12, 42, "#2f4a63", 6)}${txt(x, y + 22, name, size, "#fff")}
    ${Array.from({ length: floors }, (_, f) => Array.from({ length: cols }, (_, i) => R(x - w / 2 + step * (i + 0.5) - 9, y + 46 + f * 34, 18, 22, "#fff3c4", 2)).join("")).join("")}${R(x - 14, ground - 42, 28, 42, "#7a4f32", 3)}`;
};
const SOL = "#f2b632", MAR = "#8a9bab", LUNA = "#a58fd0";
const inn = (thing, x, y, s, price) => put(thing, x, y, s) + label(x, 318, price, 104, 34, "#c0533b");
const juice = `<path d="M-30 -54 H30 L23 46 H-23 Z" fill="#f7a63a" stroke="#fff" stroke-width="6"/><path d="M10 -50 L24 -90" stroke="#d8402b" stroke-width="8" stroke-linecap="round"/>`;
const table = `${R(0, 0, 480, 360, "#fdeedd")}${R(0, 252, 480, 108, "#b77d4f")}${R(0, 246, 480, 12, "#d3a878")}`;
const age = (x, t, c) => `<circle cx="${x}" cy="306" r="40" fill="#fff" stroke="${c}" stroke-width="7"/>${txt(x, 320, t, 40, c)}`;
const portrait = (bg2, a, b, n1, n2) => `${R(0, 0, 240, 360, bg2[0])}${R(240, 0, 240, 360, bg2[1])}${a}${b}${R(237, 0, 6, 360, "#fff")}${age(196, n1, "#3b78c2")}${age(436, n2, "#3b78c2")}`;
const cloud = (x, y, s) => put(`<g fill="#fff"><circle cx="-34" cy="4" r="24"/><circle cx="0" cy="-10" r="34"/><circle cx="36" cy="4" r="25"/><rect x="-56" y="2" width="116" height="27" rx="13"/></g>`, x, y, s);

export default {
  "comparar-altura": floor("#e3edf6", "#d8b48c") + line(62, 60, 420, "#3f8f5f") + line(126, 250, 420, "#d98a1f") + whole(martin, 150, 100, 0.56, 336, M) + whole(paula, 330, 164, 0.52, 336, P),
  "comparar-camarero": floor("#f3dfc4", "#c99a70") + line(62, 50, 430, "#3f8f5f") + whole(martin, 150, 100, 0.56, 336, M) + whole(waiter, 330, 104, 0.56, 336, "#2f3440"),
  "comparar-maletas": floor("#eef2e6", "#d8b48c") + whole(paula, 74, 138, 0.52, 336, P) + suitcase(178, 270, 3.7, "#d8402b") + whole(martin, 328, 110, 0.56, 336, M) + suitcase(424, 310, 1.6, "#3b78c2"),
  "comparar-velocidad": `${R(0, 0, 480, 180, "#cfe8f6")}${R(0, 180, 480, 180, "#d6ecc8")}${R(0, 144, 480, 12, "#6f655a")}${train(180, 86, 1)}${R(0, 314, 480, 12, "#b9a68e")}${bike(180, 270, 1)}${label(392, 60, "300 km/h", 156, 30)}${label(392, 250, "20 km/h", 156, 30)}${R(0, 177, 480, 6, "#fff")}`,
  "comparar-casa-hotel": `${street()}${hotel(326, 190, 262, 316, "#f0c9a0", "HOTEL", 5, 30)}${put(THINGS.casa[1], 108, 268, 1.05)}`,
  "comparar-precio": `${table}${inn(FOOD.cafe, 126, 170, 1.3, "2 €")}${inn(FOOD.helado, 354, 160, 1.15, "4 €")}`,
  "comparar-precio-igual": `${table}${inn(FOOD.cafe, 126, 170, 1.3, "2 €")}${inn(juice, 354, 186, 1.2, "2 €")}`,
  "comparar-edad": portrait(["#fdeedd", "#dfeee6"], paula(112, 172, 0.92), martin(352, 172, 0.92), 31, 32),
  "comparar-edad-abuelos": portrait(["#eef0df", "#f3e6f0"], person(112, 172, 0.92, { hair: "#d9d6d1", style: "bald", shirt: "#7a8f5a", glasses: true, moustache: true, old: true }), person(352, 172, 0.92, { hair: "#d9d6d1", style: "bun", shirt: "#a86a9a", old: true }), 90, 80),
  "comparar-hoteles": `${street()}${hotel(120, 140, 210, 270, LUNA, "Luna", 4)}${hotel(360, 140, 210, 270, MAR, "Mar", 4)}${R(20, 288, 200, 52, "#fff", 12)}${R(260, 288, 200, 52, "#fff", 12)}${rate(120, 314, 5, 16)}${rate(360, 314, 1, 16)}<path d="M296 128 l14 22 l-10 16 l16 24" stroke="#4d5a66" stroke-width="5" fill="none"/>`,
  "tres-altura": floor("#e6f3e2", "#d8b48c") + whole((x, y, s) => person(x, y, s, PRIMA), 86, 208, 0.44, 336, "#4f7fae") + whole(paula, 236, 156, 0.5, 336, P) + whole(martin, 392, 92, 0.54, 336, M),
  "tres-velocidad": `${R(0, 0, 480, 122, "#bfe4f5")}${R(0, 122, 480, 120, "#e6f1e0")}${R(0, 242, 480, 118, "#d6ecc8")}${put(THINGS.avion[1], 160, 62, 1.35)}${wind(72, 44)}${train(160, 180, 0.8)}${R(0, 224, 480, 9, "#6f655a")}${bike(160, 314, 0.72)}${R(0, 344, 480, 8, "#b9a68e")}${label(380, 62, "900 km/h", 160, 31)}${label(380, 180, "300 km/h", 160, 31)}${label(380, 302, "20 km/h", 160, 31)}${R(0, 119, 480, 6, "#fff")}${R(0, 239, 480, 6, "#fff")}`,
  "tres-hoteles": `${street()}${[[82, 104, 128, SOL, "Sol", 3, "50 €", 3], [232, 112, 178, MAR, "Mar", 3, "85 €", 1], [392, 144, 246, LUNA, "Luna", 4, "200 €", 5]].map(([x, w, h, c, n, k, p, st]) => hotel(x, w, h, 270, c, n, k) + R(x - 66, 280, 132, 74, "#fff", 10) + rate(x, 296, st, 11) + txt(x, 343, p, 30, "#c0533b")).join("")}`,
  "isimo-alto": `${street("#a9dcf5")}${R(190, 24, 100, 292, "#5b8fd0")}<path d="M190 24 L240 -20 L290 24 Z" fill="#3b6fb0"/>${Array.from({ length: 11 }, (_, r) => [202, 230, 258].map((x) => R(x, 38 + r * 24, 20, 13, "#fff3c4")).join("")).join("")}${cloud(150, 84, 0.9)}${cloud(330, 124, 0.8)}${put(THINGS.casa[1], 84, 294, 0.42)}${put(THINGS.casa[1], 390, 294, 0.42)}`,
  "isimo-caro": `${R(0, 0, 480, 360, "#fdeedd")}${put(FOOD.cafe, 150, 210, 1.7)}<g transform="rotate(-6 340 150)">${R(236, 96, 214, 104, "#fff", 14, 'stroke="#c0533b" stroke-width="7"')}${txt(343, 172, "90 €", 74, "#c0533b")}</g>`,
  "isimo-grande": floor("#eef2e6", "#d8b48c") + suitcase(296, 214, 7.4, "#d8402b") + whole(martin, 74, 168, 0.4, 340, M),
  "isimo-pequena": floor("#e4e0f2", "#d8b48c") + martin(190, 160, 1) + `<path d="M262 282 Q330 316 372 262" stroke="#3f6b57" stroke-width="28" fill="none" stroke-linecap="round"/><path d="M350 252 Q376 274 402 252" stroke="#e9b48f" stroke-width="20" fill="none" stroke-linecap="round"/>` + suitcase(376, 230, 0.95, "#d8402b"),
};
