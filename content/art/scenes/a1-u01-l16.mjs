// A1 · Unit 1 · Lesson 16 (números del 1 al 1000): numero-<n> with blocks: a square = 100, a tower = 10, a loose block = 1 (1–20 and the tens are in a1-u01.mjs).
// viaje-<x> = signs with a number in digits: habitacion-<n>, precio-<n>, km-<city>, vuelo-<n>, tren-<n>. More: add them at the end.
import { sans } from "../kit.mjs";
import { suitcase } from "./a1-u01.mjs";

const COLORS = ["#3b78c2", "#3f8f5f", "#d98a1f", "#c9483a", "#6c5fb0"];
const text = (x, y, t, size, fill) => `<text x="${x}" y="${y}" text-anchor="middle" ${sans} font-weight="700" font-size="${size}" fill="${fill}">${t}</text>`;
const bg = (c) => `<rect width="480" height="360" fill="${c}"/>`;

// 21–99: towers of ten and, in another colour, the loose units.
const tens = (n) => {
  const t = Math.floor(n / 10), u = n % 10, c = COLORS[n % 5], c2 = COLORS[(n + 2) % 5], w = 38;
  const cols = u > 5 ? 2 : 1, x0 = 240 - (t * w + 16 + cols * w) / 2;
  const block = (x, j, f) => `<rect x="${x}" y="${330 - 13 * (j + 1)}" width="28" height="11" rx="3" fill="${f}" opacity="${j % 2 ? 0.7 : 1}"/>`;
  return bg("#fbf4ea") + text(240, 168, `${t}<tspan fill="${c2}">${u}</tspan>`, 170, c)
    + Array.from({ length: t }, (_, i) => Array.from({ length: 10 }, (_, j) => block(x0 + i * w + 5, j, c)).join("")).join("")
    + Array.from({ length: u }, (_, i) => block(x0 + t * w + 21 + Math.floor(i / 5) * w, i % 5, c2)).join("");
};
// 200–1000: one 10×10 square per hundred.
const hundreds = (n) => {
  const k = n / 100, c = COLORS[(k - 1) % 5], per = k > 5 ? Math.ceil(k / 2) : k, S = k > 5 ? 66 : 80, gap = S + 12;
  const square = (x, y) => `<rect x="${x}" y="${y}" width="${S}" height="${S}" rx="5" fill="${c}"/><path d="${Array.from({ length: 9 }, (_, i) => `M${x + ((i + 1) * S) / 10} ${y} v${S} M${x} ${y + ((i + 1) * S) / 10} h${S}`).join(" ")}" stroke="#fbf4ea" stroke-width="1.6"/>`;
  return bg("#fbf4ea") + text(240, k > 5 ? 150 : 170, n, k > 5 ? 150 : 170, c) + Array.from({ length: k }, (_, i) => {
    const r = Math.floor(i / per), inRow = Math.min(per, k - r * per);
    return square(240 + ((i % per) - (inRow - 1) / 2) * gap - S / 2, k > 5 ? 184 + r * 78 : 222);
  }).join("");
};

const room = (n) => `${bg("#f0dcc0")}<rect y="320" width="480" height="40" fill="#a86a4a"/><rect x="130" y="30" width="220" height="292" rx="6" fill="#6b4630"/><rect x="144" y="44" width="192" height="278" rx="3" fill="#96633f"/>
  <rect x="164" y="214" width="152" height="90" rx="4" fill="none" stroke="#7a4f32" stroke-width="5"/><rect x="168" y="76" width="144" height="92" rx="12" fill="#f7e3a8" stroke="#c99a3a" stroke-width="5"/>${text(240, 145, n, 66, "#5a3a26")}
  <circle cx="314" cy="192" r="10" fill="#e8c46a"/>${suitcase(406, 296, 1.7, "#3b78c2")}`;
const price = (n) => `${bg("#fdeedd")}<g transform="translate(240 180) rotate(-6)"><path d="M-190 0 L-120 -96 H180 Q192 -96 192 -84 V84 Q192 96 180 96 H-120 Z" fill="#f9b934" stroke="#d9932a" stroke-width="5" stroke-linejoin="round"/><circle cx="-128" cy="0" r="16" fill="#fdeedd" stroke="#d9932a" stroke-width="5"/>${text(44, 40, `${n} €`, 112, "#7a2f1f")}</g>`;
const road = (city, n) => `${bg("#cfe8f6")}<path d="M0 270 Q120 210 240 262 T480 240 V360 H0 Z" fill="#a9cf8a"/><rect x="130" y="180" width="14" height="150" fill="#8b959f"/><rect x="336" y="180" width="14" height="150" fill="#8b959f"/>
  <rect x="50" y="50" width="380" height="154" rx="14" fill="#2467b3" stroke="#fff" stroke-width="6"/>${text(240, 112, city, 46, "#fff")}${text(240, 178, `${n} km`, 58, "#fff")}`;
const flight = (n) => `${bg("#cfe8f6")}<g fill="#fff"><ellipse cx="90" cy="70" rx="58" ry="20"/><ellipse cx="124" cy="56" rx="38" ry="20"/><ellipse cx="392" cy="318" rx="64" ry="20"/><ellipse cx="356" cy="304" rx="38" ry="20"/></g>
  <path d="M52 196 L30 96 H76 L132 174 Z" fill="#c9483a"/><path d="M40 190 Q44 164 90 164 H360 Q446 170 458 210 Q446 246 360 248 H120 Q52 238 40 190 Z" fill="#fff" stroke="#8a9bab" stroke-width="4"/><path d="M398 180 Q430 188 440 204 H398 Z" fill="#6db3dc"/>
  ${text(268, 226, n, 60, "#2f4a63")}<path d="M176 240 H262 L176 324 H134 Z" fill="#a9b8c6" stroke="#8a9bab" stroke-width="4" stroke-linejoin="round"/>`;
const train = (n) => `${bg("#e6f1e0")}<rect y="284" width="480" height="76" fill="#b9a68e"/><path d="M0 302 H480 M0 326 H480" stroke="#6f655a" stroke-width="7"/>
  <path d="M0 92 H300 Q398 100 446 218 Q456 280 410 284 H0 Z" fill="#fff" stroke="#8a9bab" stroke-width="4"/><path d="M0 236 H452 Q454 280 410 284 H0 Z" fill="#c9483a"/><path d="M318 118 Q380 134 412 188 H318 Z" fill="#6db3dc"/>
  <g fill="#6db3dc"><rect x="18" y="118" width="54" height="56" rx="8"/><rect x="246" y="118" width="54" height="56" rx="8"/></g><rect x="86" y="112" width="146" height="84" rx="12" fill="#2f4a63"/>${text(159, 176, n, 64, "#ffe08a")}
  <g fill="#33383f"><circle cx="70" cy="288" r="18"/><circle cx="130" cy="288" r="18"/><circle cx="320" cy="288" r="18"/><circle cx="380" cy="288" r="18"/></g>`;

const TENS = [21, 22, 23, 24, 25, 26, 27, 28, 29, 31, 42, 53, 64, 75, 86, 97, 99];
const HUNDREDS = [200, 300, 400, 500, 600, 700, 800, 900, 1000];
export default {
  ...Object.fromEntries(TENS.map((n) => [`numero-${n}`, tens(n)])),
  ...Object.fromEntries(HUNDREDS.map((n) => [`numero-${n}`, hundreds(n)])),
  "viaje-habitacion-214": room(214),
  "viaje-habitacion-327": room(327),
  "viaje-precio-75": price(75),
  "viaje-precio-85": price(85),
  "viaje-km-barcelona": road("Barcelona", 620),
  "viaje-km-sevilla": road("Sevilla", 530),
  "viaje-vuelo-900": flight(900),
  "viaje-tren-128": train(128),
};
