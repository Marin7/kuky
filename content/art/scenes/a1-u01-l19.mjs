// A1 · Unit 1 · Lesson 19 (rutina diaria): rutina-<x> = Paula doing it, rutina-<x>-martin = the same with Martin, no words.
// levantarse / acostarse are a pair (arrow out of the bed by day, into the bed by night), and so are ir / volver (office by day, home at sunset).
// rutina-martin = his day in six small pictures with the time under each one.
import { paula, martin, sunRays, stars, sans } from "../kit.mjs";
import { T as HOME, BACK, at } from "./a1-u01-l11.mjs";
import { T as FOOD } from "./a1-u01-l13.mjs";

const WHO = {
  paula: { draw: paula, skin: "#efbb97", shirt: "#8fb4e3", legs: "#3d4f73" },
  martin: { draw: martin, skin: "#e9b48f", shirt: "#3f6b57", legs: "#4a4f5a" },
};
const R = (x, y, w, h, f, r = 0, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${more}/>`;
const limb = (d, w, c) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const hand = (x, y, c, r = 14) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const inside = (wall, ground) => `${R(0, 0, 480, 360, wall)}${R(0, 270, 480, 90, ground)}${R(0, 264, 480, 8, "#fff")}`;
const moon = (x, y, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-4 -24 a24 24 0 1 0 26 32 a20 20 0 0 1 -26 -32 Z" fill="#fdf1c7"/>`;

// A window with the time of day: "early" (sunrise), "noon", "night".
const windowAt = (x, y, w, h, when) => {
  const sky = { early: "#fcd9a8", noon: "#a9dcf4", night: "#34437a" }[when], hill = { early: "#a9b86a", noon: "#8cc46a", night: "#26335c" }[when];
  const light = when === "night" ? moon(w * 0.66, h * 0.32, 0.9) + stars([[w * 0.2, h * 0.25], [w * 0.34, h * 0.5], [w * 0.86, h * 0.62]])
    : when === "noon" ? sunRays(w * 0.66, h * 0.32, 21, 29, 12, "#f7c64a", 4) + `<circle cx="${w * 0.66}" cy="${h * 0.32}" r="16" fill="#f9b934"/>`
      : sunRays(w * 0.5, h * 0.72, 27, 38, 12, "#f59a3c", 5) + `<circle cx="${w * 0.5}" cy="${h * 0.72}" r="22" fill="#f7862e"/>`;
  return `${R(x - 8, y - 8, w + 16, h + 16, "#fff", 5)}<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${R(0, 0, w, h, sky)}${light}<path d="M0 ${h * 0.82} Q${w * 0.3} ${h * 0.64} ${w * 0.55} ${h * 0.8} T${w} ${h * 0.76} V${h} H0 Z" fill="${hill}"/></svg>${R(x + w / 2 - 3, y, 6, h, "#fff")}${R(x - 14, y + h + 6, w + 28, 10, "#e0cfb8", 3)}`;
};
const wallClock = (x, y, h, m = 0, r = 34) => {
  const p = (deg, l) => `L${x + Math.sin(deg * Math.PI / 180) * l} ${y - Math.cos(deg * Math.PI / 180) * l}`;
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#b5381f" stroke-width="6"/>${[0, 90, 180, 270].map((a) => `<circle cx="${x + Math.sin(a * Math.PI / 180) * (r - 9)}" cy="${y - Math.cos(a * Math.PI / 180) * (r - 9)}" r="2.5" fill="#33383f"/>`).join("")}<path d="M${x} ${y} ${p(h * 30 + m / 2, r * 0.45)} M${x} ${y} ${p(m * 6, r * 0.7)}" stroke="#33383f" stroke-width="5" stroke-linecap="round"/>`;
};
const arrow = (d, tip, a) => `<path d="${d}" stroke="#fff" stroke-width="18" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#e2483a" stroke-width="10" fill="none" stroke-linecap="round"/><path transform="translate(${tip}) rotate(${a})" d="M22 0 L-12 -20 V20 Z" fill="#e2483a" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>`;

// The whole person, standing: the usual figure on two legs. The feet are at hy + 330 s.
const standing = (w, x, hy, s, { mood = null, front = "", shoes = "#8a5a3c" } = {}) => `<g transform="translate(${x} ${hy}) scale(${s})">${R(-66, 196, 58, 126, w.legs, 10)}${R(8, 196, 58, 126, w.legs, 10)}${R(-80, 306, 72, 26, shoes, 13)}${R(8, 306, 72, 26, shoes, 13)}</g>${w.draw(x, hy, s, { mood })}<g transform="translate(${x} ${hy}) scale(${s})">${front}</g>`;
const armsUp = (w) => limb("M-78 128 Q-122 60 -84 -44", 27, w.shirt) + hand(-82, -56, w.skin, 16) + limb("M78 128 Q122 60 84 -44", 27, w.shirt) + hand(82, -56, w.skin, 16);
const bag = (w) => limb("M80 130 Q106 180 98 226", 27, w.shirt) + `<path d="M76 244 Q98 214 120 244" stroke="#5e3b26" stroke-width="7" fill="none"/>${R(52, 242, 92, 62, "#9a5a34", 8)}${R(52, 262, 92, 7, "#5e3b26")}` + hand(98, 232, w.skin, 14);

const alarm = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-16 24 L-24 36 M16 24 L24 36" stroke="#33383f" stroke-width="6" stroke-linecap="round"/><circle cx="-19" cy="-26" r="12" fill="#f2b632"/><circle cx="19" cy="-26" r="12" fill="#f2b632"/><circle r="30" fill="#fff" stroke="#e2483a" stroke-width="8"/><path d="M0 0 V-19 M0 0 L-7 12" stroke="#33383f" stroke-width="5" stroke-linecap="round"/><path d="M-46 -34 q-12 16 -6 34 M46 -34 q12 16 6 34 M-60 -42 q-16 24 -8 50 M60 -42 q16 24 8 50" stroke="#e2483a" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
const table = (y, c = "#c48a5a", d = "#a86f45") => `${R(0, y, 480, 360 - y, d)}${R(0, y - 6, 480, 14, c)}`;
const food = (n, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${FOOD[n]}</g>`;
const juice = (x, y, c = "#f7a63a") => `<g transform="translate(${x} ${y})"><path d="M-18 -56 H18 L14 0 H-14 Z" fill="#fff" opacity=".8"/><path d="M-16 -40 H16 L14 0 H-14 Z" fill="${c}"/></g>`;
const toast = (x, y) => `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="6" rx="66" ry="14" fill="#fff" stroke="#d5dce2" stroke-width="2"/><path d="M-44 0 Q-54 -26 -28 -28 H6 Q26 -26 18 0 Z" fill="#c98744"/><path d="M-36 -4 Q-42 -22 -26 -22 H4 Q18 -20 12 -4 Z" fill="#f6d79a"/><path d="M-26 -18 q10 -5 22 0 q8 8 -4 10 q-16 3 -18 -10 Z" fill="#d8402b"/></g>`;
const fork = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})" stroke="#8b959f" stroke-linecap="round" fill="none"><path d="M0 0 V54" stroke-width="6"/><path d="M-9 -26 V-8 Q-9 0 0 0 Q9 0 9 -8 V-26 M0 -26 V0" stroke-width="4"/></g>`;
const salad = (x, y) => `<g transform="translate(${x} ${y})">${[[-40, -26, 20], [-14, -36, 22], [16, -34, 22], [42, -24, 19]].map(([a, b, r], i) => `<circle cx="${a}" cy="${b}" r="${r}" fill="${i % 2 ? "#7fbf5a" : "#5fa548"}"/>`).join("")}<circle cx="-26" cy="-38" r="10" fill="#e2483a"/><circle cx="26" cy="-42" r="10" fill="#e2483a"/><path d="M-70 -22 H70 Q62 26 0 26 Q-62 26 -70 -22 Z" fill="#fff" stroke="#d5dce2" stroke-width="2"/></g>`;
const office = (x, y) => `<g transform="translate(${x} ${y})">${R(-62, -236, 124, 236, "#7d9bb8", 4)}${[0, 1, 2, 3].map((r) => [0, 1, 2].map((c) => R(-48 + c * 35, -220 + r * 42, 26, 28, "#dff1fa", 2)).join("")).join("")}${R(-20, -50, 40, 50, "#33435a", 3)}</g>`;
const home = (x, y) => `<g transform="translate(${x} ${y})">${R(-66, -100, 132, 100, "#fbe6c8")}<path d="M-84 -96 L0 -168 L84 -96 Z" fill="#c0533b"/>${R(-18, -58, 36, 58, "#8a5a3c", 3)}${R(-54, -78, 28, 28, "#ffe08a", 2)}${R(28, -78, 28, 28, "#ffe08a", 2)}</g>`;
const street = (sky, grass) => `${R(0, 0, 480, 360, sky)}${R(0, 262, 480, 98, grass)}${R(0, 290, 480, 70, "#c9ced4")}${R(0, 288, 480, 5, "#fff")}`;

const SCENE = {
  despertarse: (w) => `${inside("#fdeedd", "#c99a70")}${windowAt(34, 40, 104, 104, "early")}${R(150, 84, 220, 190, "#8a5a3c", 18)}${R(172, 116, 176, 110, "#fff", 26, 'stroke="#d3dcea" stroke-width="3"')}${w.draw(260, 156, 0.8, { mood: "tired" })}
    <path d="M128 246 Q260 214 392 246 V360 H128 Z" fill="#5b8fd0"/><path d="M128 246 Q260 214 392 246 V272 Q260 240 128 272 Z" fill="#a9c6ec"/>${R(394, 266, 86, 94, "#b77d4f", 4)}${R(388, 258, 92, 12, "#8a5a3c", 4)}${alarm(424, 220)}`,
  levantarse: (w) => `${inside("#fdeedd", "#c99a70")}${windowAt(52, 34, 116, 104, "early")}${at(HOME.cama, 136, 326, 1.02)}${standing(w, 372, 116, 0.62, { front: armsUp(w), mood: "happy" })}${arrow("M150 210 Q190 146 262 182", "268 186", 34)}`,
  ducharse: (w) => `${BACK.bano}<path d="M392 330 V44 Q392 26 372 26 H262 V48" stroke="#7d8a95" stroke-width="11" fill="none"/>${w.draw(240, 184, 0.92, { mood: "happy" })}${[[-34, -72, 20], [-8, -86, 24], [22, -78, 21], [44, -58, 14], [-52, -52, 13]].map(([x, y, r]) => `<circle cx="${240 + x}" cy="${184 + y}" r="${r}" fill="#fff" stroke="#cfe3ee" stroke-width="2"/>`).join("")}
    <path d="M212 70 Q214 46 262 46 Q310 46 312 70 Z" fill="#7d8a95"/><path d="M222 80 L176 232 M240 80 L214 104 M286 80 L304 232 M304 80 L344 232 M212 80 L142 210" stroke="#3f9fd0" stroke-width="6" stroke-dasharray="16 13" stroke-linecap="round"/>${R(84, 240, 312, 120, "#8fd0e4")}${R(84, 240, 312, 9, "#5f9fb6")}<path d="M112 340 L190 262 M150 350 L244 262 M300 350 L374 274" stroke="#fff" stroke-width="9" opacity=".5" stroke-linecap="round"/>`,
  vestirse: (w) => `${inside("#e8e0f2", "#c99a70")}${R(262, 26, 196, 284, "#8a5a3c", 6)}${R(274, 38, 172, 262, "#5e3b26", 3)}${R(274, 62, 172, 7, "#cfd6dc")}${[[300, "#f2b632"], [342, "#5fa05a"], [384, "#e86a92"], [424, "#5b8fd0"]].map(([x, c]) => `<path d="M${x} 64 v14 M${x - 18} 90 L${x} 78 L${x + 18} 90" stroke="#cfd6dc" stroke-width="4" fill="none"/><path d="M${x - 19} 90 H${x + 19} L${x + 22} 208 H${x - 22} Z" fill="${c}"/>`).join("")}
    ${w.draw(158, 136, 0.96)}<path d="M126 220 Q80 232 64 292 L56 360 H132 L138 250 Z" fill="#d8574a"/><path d="M190 220 Q236 232 246 270 L262 360 H186 L178 250 Z" fill="#d8574a"/><path d="M126 220 L138 250 L132 360 M190 220 L178 250 L186 360" stroke="#a83a30" stroke-width="5" fill="none" stroke-linejoin="round"/>${limb("M82 262 Q58 330 122 316", 28, "#c24a3e")}${hand(134, 310, w.skin)}${limb("M234 262 Q276 214 262 146", 28, "#c24a3e")}${hand(260, 130, w.skin, 15)}`,
  desayunar: (w) => `${inside("#fdf1d8", "#d8b48c")}${windowAt(330, 40, 116, 112, "early")}${w.draw(196, 126, 0.94, { arm: "cup" })}${table(296)}${toast(318, 304)}${juice(404, 312)}${food("naranjas", 74, 296, 0.6)}`,
  dientes: (w) => `${BACK.bano}${R(112, 14, 256, 246, "#d9a441", 26)}${R(124, 26, 232, 222, "#e6f5fb", 18)}<path d="M142 98 L192 42 M146 140 L176 106" stroke="#fff" stroke-width="10" stroke-linecap="round"/>${w.draw(236, 158, 0.98, { mood: "happy" })}${limb("M322 278 Q396 260 332 206", 28, w.shirt)}${R(244, 186, 104, 11, "#e2483a", 5)}${R(236, 176, 34, 13, "#fff", 3, 'stroke="#9fb9c4" stroke-width="2"')}${hand(330, 194, w.skin, 15)}${[[226, 196, 10], [242, 204, 11], [258, 200, 8], [214, 206, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#bfe0ee" stroke-width="2"/>`).join("")}
    <path d="M96 322 H384 Q372 360 330 360 H150 Q108 360 96 322 Z" fill="#fff" stroke="#b7c5cf" stroke-width="3"/>`,
  ir: (w) => `${street("#bfe4f5", "#a9cf8a")}${sunRays(62, 58, 32, 44, 12, "#f7c64a", 5)}<circle cx="62" cy="58" r="25" fill="#f9b934"/>${office(392, 292)}${standing(w, 122, 120, 0.64, { front: bag(w), shoes: "#33383f" })}${arrow("M216 236 H284", "292 236", 0)}`,
  volver: (w) => `${street("#f6b48a", "#8fae72")}<circle cx="246" cy="262" r="46" fill="#f7862e"/>${R(0, 262, 480, 28, "#8fae72")}${R(0, 288, 480, 72, "#b9bec6")}${home(106, 292)}${standing(w, 368, 120, 0.64, { front: bag(w), shoes: "#33383f" })}${arrow("M282 224 H214", "206 224", 180)}`,
  trabajar: (w) => `${inside("#e4ecf2", "#b9c5ce")}${windowAt(338, 36, 108, 106, "noon")}${R(24, 56, 116, 10, "#8a5a3c")}${[["#d8574a", 32], ["#5fa05a", 50], ["#f2b632", 68], ["#5b8fd0", 92]].map(([c, x]) => R(x, 8, 15, 48, c, 2)).join("")}${w.draw(236, 134, 0.94)}${table(300)}${limb(`M160 250 Q132 292 176 296`, 26, w.shirt)}${limb("M312 250 Q340 292 296 296", 26, w.shirt)}<path d="M158 222 H314 L322 306 H150 Z" fill="#5a626b"/><path d="M166 230 H306 L313 298 H159 Z" fill="#6d757e"/><circle cx="236" cy="264" r="10" fill="#cfd6dc"/>${R(136, 302, 200, 10, "#33383f", 4)}<path d="M380 268 h38 l-4 38 h-30 Z" fill="#fff"/><path d="M418 276 q16 2 12 14 q-4 8 -14 6" stroke="#fff" stroke-width="6" fill="none"/>`,
  comer: (w) => `${inside("#fde3c4", "#d8b48c")}${windowAt(338, 38, 110, 108, "noon")}${wallClock(74, 84, 2)}${w.draw(212, 130, 0.94)}${table(298)}${food("paella", 214, 302, 1.25)}${limb("M284 238 Q360 262 318 206", 27, w.shirt)}${fork(300, 176, -52)}${hand(322, 196, w.skin)}${juice(408, 316, "#6fc0ea")}`,
  cenar: (w) => `${inside("#6f6a96", "#5b4a52")}${windowAt(338, 38, 110, 108, "night")}${wallClock(74, 84, 9)}${w.draw(212, 138, 0.9)}${table(298, "#b77d4f", "#8a5a3c")}${salad(204, 308)}${limb("M280 242 Q356 264 314 206", 26, w.shirt)}${fork(296, 178, -52)}${hand(318, 196, w.skin)}${juice(408, 316, "#6fc0ea")}${R(76, 262, 12, 46, "#fdf6e6")}<path d="M82 232 q-12 18 0 28 q12 -10 0 -28 Z" fill="#f9b934"/>${R(62, 304, 40, 9, "#d9a441", 4)}`,
  acostarse: (w) => `${inside("#5d6596", "#6d5560")}${windowAt(52, 34, 116, 104, "night")}${at(HOME.cama, 136, 326, 1.02)}${standing(w, 372, 116, 0.62, { mood: "tired" })}${arrow("M282 178 Q220 136 172 190", "166 198", 128)}`,
};

const DAY = [["levantarse", "7:00"], ["ducharse", "7:15"], ["desayunar", "8:00"], ["trabajar", "9:00"], ["cenar", "21:00"], ["acostarse", "23:30"]];
const day = (w) => `${R(0, 0, 480, 360, "#f3e9da")}${DAY.map(([k, time], i) => {
  const x = 8 + (i % 3) * 157, y = 8 + Math.floor(i / 3) * 176;
  return `${R(x, y, 150, 168, "#fff", 10)}<svg x="${x + 5}" y="${y + 5}" width="140" height="105" viewBox="0 0 480 360">${SCENE[k](w)}</svg>${R(x + 27, y + 119, 96, 40, "#23272d", 8)}<text x="${x + 75}" y="${y + 149}" text-anchor="middle" ${sans} font-weight="700" font-size="29" fill="#7df0a0">${time}</text>`;
}).join("")}`;

export default {
  ...Object.fromEntries(Object.entries(SCENE).flatMap(([k, draw]) => [[`rutina-${k}`, draw(WHO.paula)], [`rutina-${k}-martin`, draw(WHO.martin)]])),
  "rutina-martin": day(WHO.martin),
};
