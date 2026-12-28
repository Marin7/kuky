// A1 · Unit 4, lessons 3 and 5-9. trabajo-<x> = someone at work, trabajo-lugar-<x> = where; frecuencia-<x> = 10 circles, some ticked; semana-<n> = days ticked in a week,
// semana-martin|paula = what they do each day; opinion-<x> = phrase in the bubble; opinion-<adjective> without words; siesta-<x>, tienda-abierta|cerrada;
// horario-<x> = opening times on a sign (numbers only), horario-comidas|merienda; dia-rumania|espana = meals and bed with times; hora-dos-paises, zapatos-puerta, comida-sopa|tapas, gente-rumanos|espanoles.
import { paula, martin, person, chica, bubble, sunRays, sans, serif } from "../kit.mjs";
import { T as HOME, BACK, at } from "./a1-u01-l11.mjs";
import { T as FOOD } from "./a1-u01-l13.mjs";
import { T as WEAR } from "./a1-u01-l22.mjs";
import { v3 } from "./a1-u01.mjs";
import L10 from "./a1-u01-l10.mjs";
import L15 from "./a1-u01-l15.mjs";
import L19 from "./a1-u01-l19.mjs";
import L25 from "./a1-u01-l25.mjs";
import BASE from "./a1-u01.mjs";

const SKIN = "#efbb97";
const R = (x, y, w, h, f, r = 0, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${more}/>`;
const P = (d, f, more = "") => `<path d="${d}" fill="${f}" ${more}/>`;
const L = (d, c, w) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const C = (x, y, r, f, more = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${more}/>`;
const G = (x, y, s, inner, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${inner}</g>`;
const txt = (x, y, t, size, fill, font = sans) => `<text x="${x}" y="${y}" text-anchor="middle" ${font} font-weight="700" font-size="${size}" fill="${fill}">${t}</text>`;
const inside = (wall, ground) => `${R(0, 0, 480, 360, wall)}${R(0, 270, 480, 90, ground)}${R(0, 264, 480, 8, "#fff")}`;
const sun = (x, y, r = 28) => `${C(x, y, r, "#f9b934")}${sunRays(x, y, r + 8, r + 20, 12, "#f7c64a", 5)}`;
const outside = (sky = "#bfe4f5", ground = "#c9ced4") => `${R(0, 0, 480, 360, sky)}${R(0, 280, 480, 80, ground)}${R(0, 276, 480, 6, "#fff")}`;
const mini = (scene, x, y, w) => `<svg x="${x}" y="${y}" width="${w}" height="${w * 0.75}" viewBox="0 0 480 360">${scene}</svg>`;
const cross = (x, y, s, c) => `${R(x - s / 6, y - s / 2, s / 3, s, c, 2)}${R(x - s / 2, y - s / 6, s, s / 3, c, 2)}`;
const digital = (x, y, t, size = 30) => `${R(x - t.length * size * 0.32 - 8, y - size * 0.95, t.length * size * 0.64 + 16, size * 1.35, "#23272d", 8)}${txt(x, y + size * 0.1, t, size, "#7df0a0")}`;
const clock = (x, y, h, m = 0, r = 34) => {
  const p = (deg, l) => `${x + Math.sin(deg * Math.PI / 180) * l} ${y - Math.cos(deg * Math.PI / 180) * l}`;
  return `${C(x, y, r, "#fff", `stroke="#b5381f" stroke-width="${r / 6}"`)}${Array.from({ length: 12 }, (_, i) => `<path d="M${p(i * 30, r * 0.74)} L${p(i * 30, r * 0.84)}" stroke="#33383f" stroke-width="${i % 3 ? 2 : 4}"/>`).join("")}${L(`M${x} ${y} L${p(h * 30 + m / 2, r * 0.42)} M${x} ${y} L${p(m * 6, r * 0.66)}`, "#33383f", r / 7)}`;
};
const zzz = (x, y, c = "#5b6fb0") => `${txt(x, y, "z", 26, c, serif)}${txt(x + 22, y - 24, "z", 34, c, serif)}${txt(x + 50, y - 54, "z", 44, c, serif)}`;
const table = (y, c = "#c48a5a", d = "#a86f45") => `${R(0, y, 480, 360 - y, d)}${R(0, y - 6, 480, 14, c)}`;

// ---- Lesson 3: jobs
const collar = (x, y, s, c = "#dfe6ec") => G(x, y, s, `<path d="M-30 88 L0 150 L30 88 M0 150 V210" stroke="${c}" stroke-width="5" fill="none"/>`);
const cap = (x, y, s, c, band, badge) => G(x, y, s, `${P("M-62 -46 Q-80 -96 0 -100 Q80 -96 62 -46 Z", c)}${R(-56, -54, 112, 18, band, 4)}${P("M-60 -38 H60 Q46 -21 0 -23 Q-46 -21 -60 -38 Z", "#1d2230")}${badge}`);
const star = `<path d="M0 -92 l5 11 12 1 -9 8 3 12 -11 -6 -11 6 3 -12 -9 -8 12 -1 Z" fill="#f2c84b"/>`;
const wings = `<path d="M-26 -76 Q-10 -70 0 -80 Q10 -70 26 -76 Q12 -60 0 -62 Q-12 -60 -26 -76 Z" fill="#f2c84b"/>`;
const jobs = {
  medico: `${inside("#e3f1f4", "#b9d3d8")}${R(30, 34, 92, 92, "#fff", 10)}${cross(76, 80, 58, "#e2483a")}${person(240, 134, 1, { hair: "#8b8f96", shirt: "#ffffff", glasses: true })}${collar(240, 134, 1, "#c3d0d8")}
    ${L("M206 226 Q206 290 240 290 Q274 290 274 226 M240 290 V310", "#3b4654", 6)}${C(240, 320, 13, "#9aa6b2", 'stroke="#3b4654" stroke-width="4"')}${R(352, 200, 96, 122, "#b77d4f", 6)}${R(360, 214, 80, 100, "#fff", 3)}${R(382, 194, 36, 14, "#7d8a95", 4)}${L("M372 240 H428 M372 260 H428 M372 280 H410", "#9fb0bd", 5)}`,
  enfermera: `${inside("#fdeef0", "#e2c3c8")}${at(HOME.ventana, 392, 180, 0.8)}${person(224, 140, 1, { hair: "#8a4a28", style: "bun", shirt: "#3fa39b" })}${G(224, 140, 1, `${P("M-44 -58 L-36 -98 Q0 -108 36 -98 L44 -58 Q0 -72 -44 -58 Z", "#fff", 'stroke="#cfd8de" stroke-width="2"')}${cross(0, -82, 24, "#e2483a")}`)}
    ${L("M300 262 Q356 280 350 236", "#3fa39b", 28)}${C(350, 222, 15, SKIN)}${G(350, 196, 1.1, `${R(-9, -52, 18, 52, "#e8f6fb", 3, 'stroke="#8aa3b0" stroke-width="3"')}${R(-7, -26, 14, 24, "#6fc0ea")}${R(-13, 0, 26, 5, "#8aa3b0")}${L("M0 5 V16 M-9 16 H9 M0 -54 V-80", "#8aa3b0", 3.5)}`, 14)}`,
  cocinero: `${BACK.cocina}${person(236, 166, 0.9, { hair: "#33261e", shirt: "#ffffff", moustache: true })}${G(236, 166, 0.9, `${R(-50, -84, 100, 34, "#fff", 4, 'stroke="#d5dce2" stroke-width="2"')}${P("M-50 -80 Q-88 -108 -52 -132 Q-36 -160 0 -146 Q36 -160 52 -132 Q88 -108 50 -80 Z", "#fff", 'stroke="#d5dce2" stroke-width="2"')}${[-18, 18].map((x) => [120, 148, 176].map((y) => C(x, y, 5, "#33383f")).join("")).join("")}`)}
    ${table(312)}${G(366, 300, 1, `${L("M-52 -4 H-122", "#33383f", 12)}${P("M-58 -14 H58 L48 16 H-48 Z", "#4a505a")}${C(-24, -20, 13, "#e2483a")}${C(4, -24, 14, "#7fbf5a")}${C(30, -20, 12, "#f2b632")}${L("M-20 -48 q-8 -12 2 -24 M14 -52 q-8 -12 2 -24", "#fff", 6)}`)}`,
  policia: `${outside()}${R(384, 60, 52, 134, "#33383f", 12)}${C(410, 86, 16, "#e2483a")}${C(410, 127, 16, "#5f5a3a")}${C(410, 168, 16, "#2f5b3f")}${R(404, 194, 12, 90, "#33383f")}${person(210, 144, 1, { hair: "#33261e", shirt: "#2f4a86" })}${cap(210, 144, 1, "#2f4a86", "#1d2f5a", star)}
    ${G(210, 144, 1, `<path d="M-18 84 L0 104 L18 84" stroke="#1d2f5a" stroke-width="7" fill="none"/>${R(-62, 128, 36, 26, "#f2c84b", 5)}<path d="M0 104 V210" stroke="#1d2f5a" stroke-width="4"/>`)}${L("M290 270 Q344 262 330 196", "#2f4a86", 29)}${R(314, 150, 30, 38, SKIN, 10)}${L("M318 154 V130 M327 152 V124 M336 153 V128 M345 172 L354 158", SKIN, 8)}`,
  taxista: `${outside("#cfe8f5", "#8b939c")}${[[20, 70, 70, "#a9bccb"], [100, 30, 80, "#c5b4a6"], [330, 50, 70, "#b4c3a9"], [410, 90, 60, "#c9b2c4"]].map(([x, y, w, c]) => R(x, y, w, 210 - 0 + 70 - y, c)).join("")}
    ${P("M112 214 Q132 98 176 94 H312 Q352 98 384 214 Z", "#f7f8fa", 'stroke="#c3cad1" stroke-width="3"')}${P("M140 210 Q152 118 184 112 H304 Q332 118 352 210 Z", "#a9d8f0")}<svg x="140" y="112" width="212" height="100" viewBox="140 112 212 100">${person(294, 172, 0.62, { hair: "#6b5a4e", shirt: "#d98a1f", beard: true })}</svg>${R(236, 110, 7, 102, "#f7f8fa")}
    ${P("M40 320 V252 Q42 216 88 212 H404 Q446 220 448 262 V320 Z", "#f7f8fa", 'stroke="#c3cad1" stroke-width="3"')}${P("M150 213 L118 318 H152 L184 213 Z", "#d8402b")}${R(196, 62, 96, 34, "#f9d234", 7, 'stroke="#33383f" stroke-width="3"')}${txt(244, 88, "TAXI", 26, "#23272d")}${C(434, 256, 11, "#ffe9a0")}${[122, 364].map((x) => C(x, 318, 34, "#2b2f35") + C(x, 318, 16, "#dfe4e8")).join("")}`,
  dependienta: `${inside("#fbf0dc", "#d8b48c")}${R(20, 34, 440, 9, "#8b959f", 4)}${[["camiseta", 78], ["vestido", 392]].map(([k, x]) => G(x, 112, 0.5, WEAR[k])).join("")}${person(240, 134, 0.96, { hair: "#c98a3a", style: "ponytail", shirt: "#7a5fa0" })}${table(296)}
    ${G(112, 292, 1, `${R(-52, -44, 104, 44, "#5a626b", 6)}${R(-34, -84, 68, 34, "#33383f", 5)}${R(-28, -78, 56, 22, "#7df0a0", 2)}${[-32, -10, 12].map((x) => R(x, -34, 16, 10, "#dfe5ea", 2) + R(x, -18, 16, 10, "#dfe5ea", 2)).join("")}`)}${G(364, 292, 1, `${R(-36, -72, 72, 72, "#e2708a", 4)}${L("M-16 -72 Q-16 -98 0 -98 Q16 -98 16 -72", "#a83a56", 5)}`)}`,
  peluquera: `${inside("#efe4f3", "#cdb6d4")}${R(26, 26, 150, 190, "#d9a441", 14)}${R(36, 36, 130, 170, "#e6f5fb", 9)}${person(322, 112, 0.9, { hair: "#d8574a", style: "bob", shirt: "#33383f" })}${person(170, 218, 0.86, { hair: "#5a3222", style: "long", shirt: "#9fd0e8" })}
    ${L("M258 226 Q226 236 236 176", "#33383f", 26)}${C(238, 164, 14, SKIN)}${G(232, 136, 1, `${L("M-4 14 L-22 -30 M4 14 L18 -30", "#8b959f", 6)}${C(-12, 24, 9, "none", 'stroke="#e2483a" stroke-width="6"')}${C(12, 24, 9, "none", 'stroke="#e2483a" stroke-width="6"')}`, -38)}`,
  bombero: `${outside("#fbd9b8", "#8b939c")}${R(300, 90, 160, 190, "#c98f6a")}${[318, 388].map((x) => R(x, 112, 50, 54, "#5a3a26", 3) + P(`M${x + 4} 166 Q${x - 6} 130 ${x + 16} 112 Q${x + 18} 90 ${x + 28} 70 Q${x + 34} 104 ${x + 46} 122 Q${x + 54} 146 ${x + 46} 166 Z`, "#f08a24") + P(`M${x + 14} 166 Q${x + 10} 144 ${x + 26} 120 Q${x + 42} 146 ${x + 36} 166 Z`, "#ffd84a")).join("")}
    ${person(154, 146, 1, { hair: "#33261e", shirt: "#c23a2c" })}${G(154, 146, 1, `${P("M-66 -36 Q-62 -100 0 -104 Q62 -100 66 -36 Q0 -58 -66 -36 Z", "#f2c230", 'stroke="#c99a18" stroke-width="3"')}${P("M-14 -98 H14 L10 -52 H-10 Z", "#e0a81e")}${R(-84, 150, 168, 16, "#f9e25a")}<path d="M0 100 V210" stroke="#8a261c" stroke-width="5"/>`)}
    ${L("M222 268 Q262 292 284 250", "#c23a2c", 28)}${L("M60 350 Q200 340 288 246", "#5f8a3a", 13)}${G(290, 240, 1, R(-9, -30, 18, 38, "#f2c230", 4), 32)}${C(278, 256, 15, "#33383f")}${L("M314 204 Q340 160 384 176 M312 200 Q330 146 372 146", "#6fc0ea", 9)}`,
  piloto: `${R(0, 0, 480, 360, "#5a6675")}${P("M24 26 H226 V186 H24 Z M254 26 H456 V186 H254 Z", "#a9dcf4", 'stroke="#33383f" stroke-width="8" stroke-linejoin="round"')}${[[70, 80], [390, 70], [120, 140]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="34" ry="12" fill="#fff"/><ellipse cx="${x + 14}" cy="${y - 9}" rx="18" ry="11" fill="#fff"/>`).join("")}
    ${R(0, 238, 480, 122, "#3b4450")}${[[36, "#e2483a"], [70, "#f2c84b"], [104, "#5fa05a"], [366, "#5fa05a"], [400, "#e2483a"], [434, "#f2c84b"]].map(([x, c]) => C(x, 264, 9, c)).join("")}${[70, 410].map((x) => C(x, 316, 27, "#1d2230", 'stroke="#aeb8c2" stroke-width="4"') + L(`M${x} 316 L${x + 12} 300`, "#7df0a0", 4)).join("")}${person(240, 152, 0.98, { hair: "#4a3324", shirt: "#ffffff" })}${cap(240, 152, 0.98, "#22325a", "#f2c84b", wings)}${G(240, 152, 0.98, `${P("M-9 98 H9 L13 180 L0 196 L-13 180 Z", "#22325a")}${[-82, 50].map((x) => R(x, 112, 32, 7, "#f2c84b") + R(x, 124, 32, 7, "#f2c84b")).join("")}`)}`,
  recepcionista: `${inside("#f6e7cf", "#c99a70")}${R(28, 30, 126, 150, "#8a5a3c", 6)}${[0, 1, 2].map((r) => [0, 1, 2].map((c) => `${C(52 + c * 38, 52 + r * 46, 7, "none", 'stroke="#f2c84b" stroke-width="4"')}${R(50 + c * 38, 58 + r * 46, 4, 20, "#f2c84b")}`).join("")).join("")}${clock(396, 82, 10, 10, 38)}${person(250, 130, 0.96, { hair: "#22262b", style: "bob", shirt: "#8f2f3f" })}
    ${table(290, "#a8683c", "#8a4f2c")}${G(380, 284, 1, `${P("M-34 0 Q-34 -34 0 -34 Q34 -34 34 0 Z", "#f2c84b")}${R(-40, -2, 80, 8, "#5e3b26", 3)}${C(0, -38, 6, "#c99a18")}`)}${G(112, 288, 1, `${R(-44, -10, 88, 10, "#fff", 2)}${L("M-34 -16 L10 -40", "#2f4a86", 6)}`)}`,
};
const building = (wall, sign, icon, windows = "#dff1fa") => `${outside("#cfe8f5", "#c9ced4")}${R(90, 74, 300, 210, wall, 4)}${R(80, 62, 320, 18, "#fff", 4)}${[112, 176, 252, 316].map((x) => R(x, 150, 48, 46, windows, 3)).join("")}${R(204, 216, 72, 68, "#5a4636", 4)}${R(238, 216, 4, 68, "#fff")}${C(240, 74, 46, sign, 'stroke="#fff" stroke-width="6"')}${icon}`;
const cutlery = (x, y, s, c = "#fff") => G(x, y, s, `${L("M-13 -4 V26 M-22 -26 V-12 Q-22 -4 -13 -4 Q-4 -4 -4 -12 V-26 M-13 -26 V-6", c, 4.5)}${L("M14 -26 V26", c, 5)}${P("M14 -28 Q28 -16 22 4 H14 Z", c)}`);
const awning = (y, colors, x0 = 60, w = 360) => Array.from({ length: 9 }, (_, i) => P(`M${x0 + (i * w) / 9} ${y} h${w / 9} v34 a${w / 18} ${w / 18} 0 0 1 ${-w / 9} 0 Z`, colors[i % 2])).join("");
const shopFront = (open) => `${outside("#cfe8f5", "#c9ced4")}${R(60, 40, 360, 244, "#e9c79a", 4)}${open
  ? `${R(84, 136, 190, 122, "#fff6d0", 3)}${G(130, 196, 0.42, WEAR.camiseta)}${G(222, 200, 0.42, WEAR.vestido)}${R(300, 136, 92, 148, "#fff0b8")}${R(376, 136, 34, 148, "#8a5a3c", 2)}${person(338, 196, 0.42, { hair: "#c98a3a", style: "ponytail", shirt: "#7a5fa0" })}${R(300, 276, 92, 8, "#8a5a3c")}`
  : `${R(84, 136, 190, 122, "#aab3bb")}${R(300, 136, 92, 148, "#aab3bb")}${Array.from({ length: 10 }, (_, i) => `${i < 9 ? L(`M86 ${148 + i * 12} H272`, "#8b959f", 3) : ""}${L(`M302 ${148 + i * 13} H390`, "#8b959f", 3)}`).join("")}${G(346, 236, 1, `${R(-15, -4, 30, 26, "#f2b632", 4)}${L("M-9 -4 V-14 Q0 -26 9 -14 V-4", "#5a626b", 5)}`)}`}${awning(84, ["#d8402b", "#fff"])}`;

// ---- Lesson 5: how often
const tick = (x, y, s, c = "#fff") => L(`M${x - 11 * s} ${y + s} L${x - 3 * s} ${y + 9 * s} L${x + 12 * s} ${y - 9 * s}`, c, 6 * s);
const scale = (n) => `${R(0, 0, 480, 360, "#fdf1e3")}${Array.from({ length: 10 }, (_, i) => { const x = 72 + (i % 5) * 84, y = 132 + Math.floor(i / 5) * 98; return i < n ? C(x, y, 36, "#4fa860") + tick(x, y, 1.5) : C(x, y, 34, "#fff", 'stroke="#d3c6b8" stroke-width="4"'); }).join("")}`;
const DAYS = ["L", "M", "X", "J", "V", "S", "D"];
const week = (on) => `${R(0, 0, 480, 360, "#e8f0f6")}${R(18, 78, 444, 204, "#fff", 16)}${P("M18 134 V94 Q18 78 34 78 H446 Q462 78 462 94 V134 Z", "#d8402b")}${[75, 392].map((x) => R(x, 60, 14, 38, "#5a626b", 7)).join("")}
  ${DAYS.map((d, i) => `${txt(50 + i * 63.5, 118, d, 28, "#fff")}${on.includes(i) ? C(50 + i * 63.5, 208, 27, "#4fa860") + tick(50 + i * 63.5, 208, 1.15) : C(50 + i * 63.5, 208, 25, "#fff", 'stroke="#dbe2e8" stroke-width="4"')}`).join("")}`;
const planner = (list) => `${R(0, 0, 480, 360, "#fff")}${R(0, 0, 480, 40, "#d8402b")}${DAYS.map((d, i) => txt(126 + i * 52, 29, d, 25, "#fff")).join("")}${list.map(([s, on], r) => { const y = 44 + r * 63; return `${r % 2 ? R(0, y - 2, 480, 63, "#f5efe7") : ""}${mini(s, 8, y + 1, 76)}${DAYS.map((_, i) => (on.includes(i) ? C(126 + i * 52, y + 29, 19, "#4fa860") + tick(126 + i * 52, y + 29, 0.85) : C(126 + i * 52, y + 29, 6, "#d8d0c6"))).join("")}`; }).join("")}`;
const ALL = [0, 1, 2, 3, 4, 5, 6];

// ---- Lesson 6: opinions
const talk = (who, text, w, size = 34) => `${inside("#e6f0dc", "#bcd7a2")}${who(240, 200, 0.95)}${bubble((480 - w) / 2, 10, w, text, size, "left", { x: 250, y: 108 })}`;
const both = (a, wa, b, wb, moodM = null) => `${inside("#fdeedd", "#e2c39e")}${paula(114, 226, 0.8)}${martin(362, 226, 0.8, { mood: moodM })}${bubble(12, 14, wa, a, 27, "left", { x: 112, y: 144 })}${bubble(468 - wb, 82, wb, b, 27, "right", { x: 366, y: 154 })}`;
const mathBoard = (inner) => `${R(0, 0, 480, 360, "#f1e6d6")}${R(24, 40, 432, 270, "#8a5a3c", 8)}${R(38, 54, 404, 242, "#2f5b46", 4)}${inner}${R(330, 304, 60, 9, "#f4f1e8", 3)}`;
const cottage = (nice) => {
  const w = nice ? "#fff3d9" : "#a9a59c", roof = nice ? "#d8574a" : "#6e6a66";
  return `${R(0, 0, 480, 360, nice ? "#bfe4f5" : "#aeb4ba")}${R(0, 270, 480, 90, nice ? "#a9cf8a" : "#8d8a78")}${nice ? sun(70, 62) : `<ellipse cx="90" cy="60" rx="70" ry="24" fill="#858c94"/><ellipse cx="380" cy="50" rx="80" ry="26" fill="#858c94"/>`}
    <g transform="${nice ? "" : "rotate(-4 240 290)"}">${R(140, 156, 210, 134, w)}${P("M116 160 L245 62 L374 160 Z", roof)}${R(218, 214, 54, 76, nice ? "#5f8fc0" : "#5a4a3e", 4)}${[160, 288].map((x) => R(x, 180, 44, 44, nice ? "#ffe08a" : "#4a4f55", 3) + (nice ? L(`M${x + 22} 180 V224 M${x} 202 H${x + 44}`, "#fff", 4) : L(`M${x - 6} 186 L${x + 50} 218 M${x - 4} 220 L${x + 48} 184`, "#8a6a4a", 8))).join("")}${nice ? "" : L("M330 160 l-14 26 14 14 -10 26 M190 158 l10 18 -12 10", "#5a564f", 4) + P("M180 112 l28 -22 14 26 -20 18 Z", "#3f3d3a")}</g>
    ${nice ? [[96, 306], [130, 322], [168, 312], [320, 312], [358, 324], [396, 306]].map(([x, y], i) => `${L(`M${x} ${y + 24} V${y}`, "#4f8a45", 5)}${[0, 72, 144, 216, 288].map((a) => C(x + Math.cos(a / 57.3) * 10, y + Math.sin(a / 57.3) * 10, 8, ["#e2708a", "#f2b632", "#8f6fc0"][i % 3])).join("")}${C(x, y, 6, "#fff3c4")}`).join("") : `${P("M70 330 h40 l-6 -44 h-28 Z", "#6a7077")}${C(118, 324, 14, "#5a564f")}${C(376, 322, 18, "#6a655c")}`}`;
};
const reading = (who, mood, cover, extra) => `${extra}${who(240, 134, 0.96, { mood })}${table(322)}${P("M128 236 Q184 218 240 240 Q296 218 352 236 V322 Q296 304 240 326 Q184 304 128 322 Z", cover)}${L("M240 240 V326", "#000", 2)}${C(134, 288, 14, who === paula ? SKIN : "#e9b48f")}${C(346, 288, 14, who === paula ? SKIN : "#e9b48f")}`;

// ---- Lesson 7: the siesta
const sleepCat = (x, y, s) => G(x, y, s, `<ellipse cx="0" cy="-42" rx="98" ry="46" fill="#9a9ea6"/>${L("M92 -34 Q104 4 40 2 Q-6 2 -30 -4", "#8b9098", 22)}${L("M-6 -84 q8 14 2 26 M24 -84 q8 14 2 26 M52 -76 q8 12 2 24", "#6f747c", 6)}${P("M-104 -62 L-100 -104 L-72 -84 Z M-32 -70 L-34 -106 L-62 -86 Z", "#9a9ea6")}<ellipse cx="-68" cy="-48" rx="48" ry="42" fill="#9a9ea6"/><ellipse cx="-68" cy="-32" rx="24" ry="18" fill="#e9e6e1"/>${L("M-94 -52 q9 8 18 0 M-60 -52 q9 8 18 0", "#33383f", 4)}${P("M-73 -40 h10 l-5 6 Z", "#e48a95")}${L("M-68 -84 v12 M-78 -82 l3 11 M-58 -82 l-3 11", "#6f747c", 4)}`);
const nap = (r, from, to) => { const p = (d) => `${Math.sin(d / 57.2958) * r} ${-Math.cos(d / 57.2958) * r}`; return P(`M0 0 L${p(from)} A${r} ${r} 0 0 1 ${p(to)} Z`, "#7fc48a"); };
const napClock = (x, y, a, b, label) => `${C(x, y, 74, "#fff", 'stroke="#b5381f" stroke-width="10"')}${G(x, y, 1, nap(62, a, b))}${Array.from({ length: 12 }, (_, i) => L(`M${x + Math.sin(i * 0.5236) * 58} ${y - Math.cos(i * 0.5236) * 58} L${x + Math.sin(i * 0.5236) * 64} ${y - Math.cos(i * 0.5236) * 64}`, "#33383f", i % 3 ? 2 : 5)).join("")}${C(x, y, 6, "#33383f")}${digital(x, y + 132, label, 34)}`;

// ---- Lesson 8: opening times
const board = (icon, color, lines) => `${R(0, 0, 480, 360, "#f3e9da")}${L("M150 74 L240 18 L330 74", "#8a6a50", 6)}${C(240, 18, 8, "#5a626b")}${R(60, 66, 360, 272, color, 22)}${R(72, 78, 336, 248, "#fff", 14)}${C(240, 134, 42, color)}${icon}${lines.map((t, i) => txt(240, (lines.length === 1 ? 262 : 234) + i * 62, t, 45, "#23272d")).join("")}`;
const day4 = (flag, bg, list) => `${R(0, 0, 480, 360, bg)}<svg x="196" y="8" width="88" height="56" viewBox="0 0 330 220" preserveAspectRatio="none">${flag}</svg>${R(196, 8, 88, 56, "none", 3, 'stroke="#fff" stroke-width="4"')}${list.map(([icon, time], i) => { const x = 16 + (i % 2) * 230, y = 74 + Math.floor(i / 2) * 142; return `${R(x, y, 218, 134, "#fff", 14)}${G(x + 60, y + 100, 0.92, icon)}${digital(x + 167, y + 78, time, 25)}`; }).join("")}`;
const cup = G(0, 0, 0.9, `<ellipse cx="0" cy="4" rx="48" ry="9" fill="#dfe5ea"/>${L("M30 -34 q24 0 18 16 q-4 12 -22 10", "#c98744", 7)}${P("M-34 -48 H34 Q34 -4 12 0 H-12 Q-34 -4 -34 -48 Z", "#d98a4a")}<ellipse cx="0" cy="-48" rx="34" ry="8" fill="#5a3420"/>${L("M-10 -62 q-6 -8 0 -16 M10 -62 q-6 -8 0 -16", "#c9bdb0", 4)}`);
const soupBowl = (s = 1) => G(0, 0, s, `<ellipse cx="0" cy="2" rx="56" ry="9" fill="#dfe5ea"/>${P("M-48 -34 H48 Q44 2 0 2 Q-44 2 -48 -34 Z", "#5b8fd0")}<ellipse cx="0" cy="-34" rx="48" ry="12" fill="#e88a3a"/>${C(-18, -36, 5, "#7fbf5a")}${C(8, -32, 5, "#fff3c4")}${C(24, -37, 4, "#7fbf5a")}${L("M-10 -54 q-6 -8 0 -16 M12 -54 q-6 -8 0 -16", "#c9bdb0", 4)}`);
const plate = `<ellipse cx="0" cy="-24" rx="38" ry="38" fill="#fff" stroke="#cfd8de" stroke-width="4"/><ellipse cx="0" cy="-24" rx="25" ry="25" fill="#f1f5f7"/>${C(-6, -28, 12, "#7fbf5a")}${C(9, -20, 10, "#e2483a")}${L("M-52 -54 V4 M52 -54 V4", "#8b959f", 6)}`;
const bed = G(0, 6, 0.42, HOME.cama);
const ES = `${R(0, 0, 330, 55, "#c60b1e")}${R(0, 55, 330, 110, "#ffc400")}${R(0, 165, 330, 55, "#c60b1e")}`, RO = v3("#002b7f", "#fcd116", "#ce1126");
const flagAt = (f, x, y, w) => `<svg x="${x}" y="${y}" width="${w}" height="${w * 0.66}" viewBox="0 0 330 220">${f}</svg>${R(x, y, w, w * 0.66, "none", 0, 'stroke="#fff" stroke-width="4"')}`;
const crowd = (f, bg, a, b, c) => `${R(0, 0, 480, 360, bg)}${flagAt(f, 165, 14, 150)}${person(112, 196, 0.8, a)}${person(368, 196, 0.8, b)}${person(240, 218, 0.86, c)}`;
const shoe = (x, y, c, flip = 1) => `<g transform="translate(${x} ${y}) scale(${flip} 1)">${P("M-34 0 V-34 H-6 Q2 -16 26 -14 Q42 -10 42 0 Z", c)}${R(-36, 0, 80, 9, "#33261e", 4)}</g>`;

export default {
  ...Object.fromEntries(Object.entries(jobs).map(([k, s]) => [`trabajo-${k}`, s])),
  "trabajo-lugar-hospital": building("#f4f7f9", "#e2483a", cross(240, 74, 52, "#fff")),
  "trabajo-lugar-restaurante": building("#f3c9a0", "#b5381f", cutlery(240, 74, 1.05), "#ffe9a8"),
  "trabajo-lugar-escuela": building("#f6dc8c", "#3f7fb8", G(240, 74, 1, `${P("M-28 -14 Q-14 -22 0 -12 Q14 -22 28 -14 V18 Q14 10 0 20 Q-14 10 -28 18 Z", "#fff")}${L("M0 -12 V20", "#3f7fb8", 3)}`)),
  "tienda-abierta": shopFront(true),
  "tienda-cerrada": shopFront(false),

  ...Object.fromEntries([["siempre", 10], ["normalmente", 8], ["a-menudo", 6], ["a-veces", 4], ["casi-nunca", 1], ["nunca", 0]].map(([k, n]) => [`frecuencia-${k}`, scale(n)])),
  "semana-7": week(ALL), "semana-1": week([5]), "semana-2": week([1, 3]), "semana-3": week([0, 2, 4]),
  "semana-martin": planner([[L19["rutina-ducharse-martin"], ALL], [L15["ocio-guitarra"], [0, 1, 3, 4]], [L15["ocio-bici"], [5, 6]], [L15["ocio-cine"], [4]], [L10["cosa-avion"] ?? BASE["cosa-avion"], []]]),
  "semana-paula": planner([[L19["rutina-desayunar"], ALL], [L15["ocio-pasear"], [0, 1, 2, 3, 5]], [L15["ocio-fotos"], [2, 5, 6]], [L15["ocio-cine"], [6]], [BASE["cosa-queso"] ?? L10["cosa-queso"], []]]),

  "opinion-creo": talk(paula, "Creo que…", 230),
  "opinion-parece": talk(martin, "Me parece que…", 310),
  "opinion-acuerdo": both("Es bonito.", 170, "Estoy de acuerdo.", 266, "happy"),
  "opinion-no-acuerdo": both("Es bonito.", 170, "No estoy de acuerdo.", 312),
  "opinion-bonito": cottage(true), "opinion-feo": cottage(false),
  "opinion-interesante": reading(martin, "happy", "#e2708a", `${inside("#fff2cf", "#e2c39e")}${sunRays(240, 134, 100, 134, 16, "#f7c64a", 7)}`),
  "opinion-aburrido": reading(paula, "tired", "#9aa6b2", `${inside("#d9dde2", "#b9b2a8")}${clock(76, 80, 4, 40, 40)}${zzz(360, 120, "#7d8a95")}`),
  "opinion-facil": mathBoard(`${txt(240, 206, "2 + 2 = 4", 74, "#f4f1e8", serif)}`),
  "opinion-dificil": mathBoard(`${txt(240, 122, "√(3x² + 7) ÷ 5y³", 42, "#f4f1e8", serif)}${txt(240, 192, "∫ 9x⁴ − 28 (y + 6)²", 40, "#f4f1e8", serif)}${txt(240, 264, "= ? ? ?", 50, "#f9d234", serif)}`),

  "siesta-paula": `${inside("#fdeedd", "#c99a70")}${at(HOME.ventana, 92, 176, 0.85)}${clock(436, 66, 3, 0, 36)}${at(HOME.sofa, 240, 344, 1.75)}${paula(240, 164, 0.78, { sleep: true })}${P("M136 268 Q240 238 344 268 L366 344 H114 Z", "#5b8fd0")}${P("M136 268 Q240 238 344 268 L348 286 Q240 256 132 286 Z", "#a9c6ec")}${zzz(312, 112)}`,
  "siesta-martin": `${R(0, 0, 480, 360, "#bfe4f5")}${sun(420, 56, 26)}${R(0, 176, 480, 54, "#3f9fd0")}${R(0, 226, 480, 134, "#f5dda4")}${R(100, 60, 9, 260, "#8a5a3c")}${P("M-20 104 Q104 -26 236 104 Q214 84 184 104 Q150 82 105 104 Q60 82 30 104 Q4 86 -20 104 Z", "#e2483a")}${R(150, 108, 184, 220, "#f7a63a", 16)}${[172, 216, 260, 304].map((x) => R(x, 108, 14, 220, "#fff")).join("")}${martin(242, 184, 0.8, { sleep: true })}${R(134, 322, 216, 14, "#8a5a3c", 5)}${zzz(320, 148)}`,
  "siesta-chica": `${inside("#fdeedd", "#c99a70")}${at(HOME.sofa, 240, 340, 1.75)}${sleepCat(248, 288, 1.15)}${zzz(130, 130)}`,
  "siesta-calor": `${R(0, 0, 480, 360, "#fbd98a")}${sun(120, 82, 46)}${R(0, 270, 480, 90, "#d9b98a")}${[[216, 120, "#fff"], [326, 104, "#f6e3c8"]].map(([x, y, c]) => `${R(x, y, 104, 270 - y, c)}${[14, 62].map((d) => R(x + d, y + 26, 28, 40, "#6a9a78", 2) + [0, 1, 2, 3].map((i) => L(`M${x + d + 3} ${y + 32 + i * 9} H${x + d + 25}`, "#4a7558", 2.5)).join("")).join("")}${R(x + 36, 208, 32, 62, "#8a5a3c", 3)}`).join("")}
    ${R(38, 178, 26, 118, "#fff", 13, 'stroke="#8b959f" stroke-width="4"')}${R(46, 192, 10, 110, "#e2483a", 5)}${C(51, 306, 21, "#e2483a", 'stroke="#8b959f" stroke-width="4"')}${txt(112, 236, "40°", 44, "#c23a2c")}`,
  "siesta-corta": `${inside("#e3f1e4", "#bcd7a2")}${napClock(118, 122, 0, 120, "20 min")}${paula(346, 154, 0.95, { mood: "happy" })}`,
  "siesta-larga": `${inside("#f6e0d6", "#d9b3a0")}${napClock(118, 122, 90, 180, "3 h")}${martin(346, 154, 0.95, { mood: "tired" })}`,

  "horario-tienda": board(G(240, 138, 0.3, WEAR.camiseta), "#c0533b", ["10:00 – 14:00", "17:00 – 20:30"]),
  "horario-banco": board(txt(240, 154, "€", 56, "#fff"), "#3f7fb8", ["8:30 – 14:00"]),
  "horario-restaurante": board(cutlery(240, 134, 1.05), "#8f2f3f", ["13:00 – 16:00", "20:00 – 24:00"]),
  "horario-museo": board(G(240, 134, 1, `${P("M-30 -8 L0 -28 L30 -8 Z", "#fff")}${[-24, -8, 8, 20].map((x) => R(x, -4, 6, 24, "#fff")).join("")}${R(-30, 20, 60, 6, "#fff")}`), "#b98a2f", ["10:00 – 19:00"]),
  "horario-farmacia": board(cross(240, 134, 50, "#fff"), "#3f9b5a", ["24 h"]),
  "horario-merienda": `${inside("#fde9d2", "#d8b48c")}${clock(80, 84, 6, 0, 44)}${paula(236, 130, 0.94, { arm: "cup" })}${table(298)}${G(384, 304, 1, FOOD.churros)}`,
  "horario-comidas": `${R(0, 0, 480, 360, "#f3e9da")}${[["rutina-desayunar", "8:00"], ["rutina-comer", "14:30"], ["", "18:00"], ["rutina-cenar", "21:30"]].map(([k, t], i) => { const x = 14 + (i % 2) * 230, y = 6 + Math.floor(i / 2) * 176; return `${R(x, y, 222, 170, "#fff", 12)}${mini(k ? L19[k].replace(/<circle[^>]*stroke="#b5381f"[\s\S]*?stroke-width="5" stroke-linecap="round"\/>/, "") : `${inside("#fde9d2", "#d8b48c")}${paula(236, 130, 0.94, { arm: "cup" })}${table(298)}${G(384, 304, 1, FOOD.churros)}`, x + 27, y + 4, 168)}${digital(x + 111, y + 153, t, 25)}`; }).join("")}`,

  "dia-rumania": day4(RO, "#cfdcf0", [[cup, "7:30"], [soupBowl(0.9), "13:00"], [plate, "19:00"], [bed, "23:00"]]),
  "dia-espana": day4(ES, "#fbe0b8", [[cup, "8:00"], [soupBowl(0.9), "14:30"], [plate, "21:30"], [bed, "24:00"]]),
  "hora-dos-paises": `${R(0, 0, 240, 360, "#fbe0b8")}${R(240, 0, 240, 360, "#cfdcf0")}${flagAt(ES, 70, 22, 100)}${flagAt(RO, 310, 22, 100)}${clock(120, 186, 2, 0, 74)}${clock(360, 186, 3, 0, 74)}${digital(120, 316, "14:00", 36)}${digital(360, 316, "15:00", 36)}`,
  "zapatos-puerta": `${inside("#f3e4cf", "#c99a70")}${R(60, 40, 130, 230, "#8a5a3c", 4)}${R(76, 58, 98, 84, "#a8744a", 3)}${R(76, 160, 98, 92, "#a8744a", 3)}${C(172, 158, 8, "#f2c84b")}${`<ellipse cx="300" cy="318" rx="160" ry="28" fill="#b5533b"/>`}${shoe(240, 306, "#33383f")}${shoe(262, 324, "#4a505a")}${shoe(344, 300, "#c98a4b")}${shoe(370, 322, "#d99a5a")}`,
  "comida-sopa": `${R(0, 0, 480, 360, "#fbeeda")}${R(0, 250, 480, 110, "#d8b48c")}${G(240, 290, 3, soupBowl(1))}`,
  "comida-tapas": `${R(0, 0, 480, 360, "#f6e3c8")}${R(0, 180, 480, 180, "#a8683c")}${[[116, 230], [350, 220], [236, 306]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="94" ry="36" fill="#fff" stroke="#d5dce2" stroke-width="3"/>`).join("")}
    ${P("M66 222 L142 198 L170 222 Z", "#f5d060", 'stroke="#c98a2a" stroke-width="3" stroke-linejoin="round"')}${P("M66 222 H170 V242 H66 Z", "#f2c02f", 'stroke="#c98a2a" stroke-width="3" stroke-linejoin="round"')}${[[316, 212], [342, 204], [370, 210], [330, 228], [358, 228], [384, 224]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="11" fill="#7f9a3a"/>${C(x + 5, y - 2, 4, "#d8402b")}`).join("")}${[[184, 300], [224, 292], [264, 300], [214, 314]].map(([x, y]) => P(`M${x} ${y} q18 -18 42 -4 q10 12 -6 16 q-24 8 -36 -12 Z`, "#c9483a", 'stroke="#f3b8a8" stroke-width="4"')).join("")}`,
  "gente-rumanos": crowd(RO, "#dbe5f3", { hair: "#7a3f22", style: "long", shirt: "#d98a1f" }, { hair: "#4a3324", shirt: "#4f7fae", beard: true }, { hair: "#c98a3a", style: "curly", shirt: "#5fa05a" }),
  "gente-espanoles": crowd(ES, "#fdeac9", { hair: "#22262b", shirt: "#8f2f3f" }, { hair: "#33261e", style: "bun", shirt: "#7a5fa0" }, { hair: "#5a3222", style: "bob", shirt: "#3fa39b" }),
};
