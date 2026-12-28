// A1 · los verbos ser, estar, vivir, tener, llamarse (a1.1.3).
// ficha-<paula|martin|chica> = card with name, age, home country/city as data, no verbs; estar-en-<madrid|barcelona> = a place with its sign;
// tener-gata = Paula with Chica.
import { paula, martin, chica, sans, sunRays, pin, house } from "../kit.mjs";
import { suitcase, flag } from "./a1-u01.mjs";

const R = (x, y, w, h, f, r = 0, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${more}/>`;
const txt = (x, y, t, size, fill = "#2b2b2b", anchor = "start") => `<text x="${x}" y="${y}" text-anchor="${anchor}" ${sans} font-weight="700" font-size="${size}" fill="${fill}">${t}</text>`;
const cake = `<path d="M-15 14 V0 Q-15 -5 -10 -5 H10 Q15 -5 15 0 V14 Z" fill="#e77f9b"/><path d="M0 -6 V-16" stroke="#3b78c2" stroke-width="4"/><circle cx="0" cy="-19" r="4" fill="#f9b934"/>`;
const work = `${R(-15, -8, 30, 22, "#8a5a3c", 4)}<path d="M-6 -8 v-6 h12 v6" stroke="#8a5a3c" stroke-width="4" fill="none"/>`;
const ro = `${R(-16, -11, 11, 22, "#002b7f")}${R(-5, -11, 11, 22, "#fcd116")}${R(6, -11, 11, 22, "#ce1126")}`;
const home = `<g transform="translate(-14 -2)">${house(0, 0, 28, "#fbf4ea", "#c0533b", "#9fd0ea")}</g>`;
const paw = `<g fill="#6f747c"><ellipse cx="0" cy="6" rx="10" ry="8"/><circle cx="-11" cy="-5" r="4.5"/><circle cx="-4" cy="-11" r="4.5"/><circle cx="4" cy="-11" r="4.5"/><circle cx="11" cy="-5" r="4.5"/></g>`;
const idCard = (color, name, who, lines) => `${R(0, 0, 480, 360, "#e9eef4")}${R(20, 24, 440, 312, "#fff", 22, `stroke="${color}" stroke-width="6"`)}
  <path d="M20 90 V46 Q20 24 42 24 H438 Q460 24 460 46 V90 Z" fill="${color}"/>${txt(240, 74, name, 42, "#fff", "middle")}
  <clipPath id="ph"><rect x="42" y="112" width="160" height="200" rx="14"/></clipPath>${R(42, 112, 160, 200, "#dcebf5", 14)}<g clip-path="url(#ph)">${who}</g>
  ${lines.map(([icon, t], i) => { const y = 112 + (200 / lines.length) * (i + 0.5); return `<g transform="translate(236 ${y})">${icon}</g>${txt(264, y + 9, t, 25)}`; }).join("")}`;
const sign = (x, y, w, t) => `${R(x - 6, y, 12, 200, "#8b959f")}${R(x - w / 2, y - 34, w, 68, "#2467b3", 12, 'stroke="#fff" stroke-width="5"')}${txt(x, y + 14, t, 38, "#fff", "middle")}`;
const block = (x, w, h, c) => `${R(x, 270 - h, w, h, c)}${Array.from({ length: Math.floor(h / 34) }, (_, r) => [0.18, 0.6].map((k) => R(x + w * k, 270 - h + 12 + r * 34, w * 0.22, 18, "#fff6d8")).join("")).join("")}`;

export default {
  "ficha-paula": idCard("#4f7fae", "Paula", paula(122, 214, 0.86), [[cake, "31 años"], [work, "profesora"], [ro, "Rumanía"], [home, "Bucarest"]]),
  "ficha-martin": idCard("#3f6b57", "Martin", martin(122, 214, 0.86), [[cake, "32 años"], [work, "informático"], [ro, "Rumanía"], [home, "Bucarest"]]),
  "ficha-chica": idCard("#6f747c", "Chica", chica(122, 318, 0.5), [[cake, "6 años"], [paw, "gata"], [home, "Bucarest"]]),
  "estar-en-madrid": `${R(0, 0, 480, 360, "#cfe8f6")}${sunRays(60, 60, 34, 46, 10, "#f7c64a", 5)}<circle cx="60" cy="60" r="26" fill="#f9b934"/>${block(110, 60, 150, "#e3b98f")}${block(180, 80, 200, "#d99f86")}${block(270, 64, 130, "#ecd0a4")}${block(400, 80, 170, "#e3b98f")}${R(0, 268, 480, 92, "#c9ced4")}
    ${sign(360, 74, 190, "Madrid")}${paula(170, 190, 0.86)}${suitcase(300, 304, 2, "#c9483a")}`,
  "estar-en-barcelona": `${R(0, 0, 480, 360, "#bfe4f5")}${sunRays(60, 60, 34, 46, 10, "#f7c64a", 5)}<circle cx="60" cy="60" r="26" fill="#f9b934"/>${R(0, 170, 480, 70, "#3f9fd0")}<path d="M0 194 q20 -10 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="#fff" stroke-width="4" fill="none" opacity=".7"/>${R(0, 238, 480, 122, "#f5dda4")}
    ${sign(340, 74, 236, "Barcelona")}${martin(150, 190, 0.86)}${suitcase(290, 304, 2, "#3b78c2")}`,
  "tener-gata": `${R(0, 0, 480, 360, "#fdeedd")}<circle cx="240" cy="190" r="160" fill="#fff" opacity=".6"/>${paula(170, 170, 0.95)}${chica(330, 344, 0.5)}<path d="M262 96 c-10 -18 -36 -8 -26 12 q8 14 26 26 q18 -12 26 -26 c10 -20 -16 -30 -26 -12 Z" fill="#e2483a"/>`,
};
