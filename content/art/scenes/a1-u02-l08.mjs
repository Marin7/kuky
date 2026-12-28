// A1 · Costumbres para saludar y presentarse en España (a1.2.8). saludar-<besos|mano|abrazo|ascensor> = without words;
// presentar = Paula introduces Martin to a woman (phrases in the bubbles); presentar-tu / presentar-usted = the same question, two ways;
// usted-q / tu-q = without words.
import { paula, martin, person, bubble } from "../kit.mjs";

const R = (x, y, w, h, f, r = 0, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${more}/>`;
const heart = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -6 q-12 -18 -24 -4 q-8 14 24 34 q32 -20 24 -34 q-12 -14 -24 4 Z" fill="#e2486a"/>`;
const sleeve = (d, c, w = 25) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const tilt = (g, a, x, y) => `<g transform="rotate(${a} ${x} ${y})">${g}</g>`;
const street = `${R(0, 0, 480, 360, "#cdeaf6")}${R(0, 70, 120, 230, "#f0cfa8")}${R(120, 40, 110, 260, "#f7e2b8")}${R(230, 86, 130, 214, "#eab79a")}${R(360, 56, 120, 244, "#f4d9b0")}${[[22, 100], [70, 100], [142, 72], [186, 72], [254, 116], [306, 116], [382, 88], [428, 88]].map(([x, y]) => R(x, y, 26, 38, "#8fb9cc", 2)).join("")}${R(0, 296, 480, 64, "#cbbfae")}`;
const office = `${R(0, 0, 480, 360, "#e4ebf0")}${R(34, 34, 130, 96, "#a9dcf4", 4, 'stroke="#fff" stroke-width="8"')}${R(330, 40, 110, 80, "#fff", 4, 'stroke="#a9b7c2" stroke-width="4"')}<path d="M346 102 L370 82 L392 92 L424 58" stroke="#d8402b" stroke-width="5" fill="none"/>${R(0, 316, 480, 44, "#a98f78")}`;
const ana = (x, y, s) => person(x, y, s, { style: "curly", hair: "#7a3b1e", shirt: "#e0a030" });
const boss = (x, y, s) => person(x, y, s, { hair: "#5a5148", shirt: "#33475e", glasses: true });
const granny = (x, y, s) => person(x, y, s, { style: "bun", hair: "#c9c9c9", shirt: "#8a5a9a", glasses: true, old: true });

export default {
  "saludar-besos": `${street}${tilt(paula(158, 160, 0.98), 7, 158, 300)}${tilt(ana(322, 160, 0.98), -11, 322, 300)}${heart(250, 60, 0.9)}${heart(286, 30, 0.65)}`,
  "saludar-mano": `${office}${martin(120, 138, 0.95)}${boss(360, 138, 0.95)}${sleeve("M160 232 Q184 286 232 268", "#3f6b57")}${sleeve("M320 232 Q296 286 248 268", "#33475e")}<ellipse cx="240" cy="266" rx="22" ry="15" fill="#e9b48f"/><path d="M232 256 q12 8 10 22" stroke="#c98d68" stroke-width="3" fill="none"/>`,
  "saludar-abrazo": `${street}${tilt(person(318, 146, 1, { hair: "#2b1d17", shirt: "#c0533b" }), -7, 318, 300)}${tilt(martin(164, 146, 1), 7, 164, 300)}${sleeve("M126 262 Q222 316 338 266", "#3f6b57", 28)}<circle cx="342" cy="264" r="15" fill="#e9b48f"/>${sleeve("M362 230 Q262 256 150 218", "#c0533b", 26)}<circle cx="144" cy="216" r="15" fill="#efbb97"/>${heart(240, 40, 0.9)}`,
  "saludar-ascensor": `${R(0, 0, 480, 360, "#e9dfd0")}${R(70, 14, 340, 330, "#8b98a3", 4)}${R(92, 36, 296, 308, "#d3dce3")}${R(92, 300, 296, 44, "#a9b4bd")}<path d="M92 210 H388" stroke="#a9b7c2" stroke-width="7"/>${paula(178, 146, 0.8)}${granny(306, 154, 0.8)}${R(92, 36, 26, 308, "#b5c1ca")}${R(362, 36, 26, 308, "#b5c1ca")}${R(424, 150, 34, 66, "#c5ced5", 6)}<path d="M441 160 l9 14 h-18 Z M441 206 l9 -14 h-18 Z" fill="#d8402b"/>`,
  presentar: `${street}${martin(78, 200, 0.76)}${paula(240, 200, 0.76)}${ana(402, 200, 0.76)}${bubble(130, 8, 220, "Te presento a Ana", 23, "left", { x: 240, y: 136 })}${bubble(4, 76, 134, "Encantado", 22, "left", { x: 78, y: 142 })}${bubble(342, 76, 134, "Encantada", 22, "right", { x: 402, y: 142 })}`,
  "presentar-tu": `${street}${martin(116, 210, 0.9)}${ana(364, 210, 0.9)}${bubble(16, 22, 300, "¿Cómo te llamas?", 30, "left", { x: 120, y: 142 })}`,
  "presentar-usted": `${street}${martin(116, 210, 0.9)}${granny(364, 210, 0.9)}${bubble(16, 22, 300, "¿Cómo se llama?", 30, "left", { x: 120, y: 142 })}`,
  "tu-q": `${street}${martin(116, 180, 0.95)}${ana(364, 180, 0.95)}${bubble(188, 26, 96, "…", 42, "left", { x: 150, y: 120 })}`,
  "usted-q": `${street}${martin(116, 180, 0.95)}${granny(364, 180, 0.95)}${bubble(188, 26, 96, "…", 42, "left", { x: 150, y: 120 })}`,
};
