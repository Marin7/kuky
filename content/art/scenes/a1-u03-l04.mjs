// A1 · el pronombre personal (a1.3.4). More pictures like persona-<x> of a1-u01-l18.mjs (someone speaks, the people meant stand in a yellow light):
// persona-<nosotras|vosotras|usted|ustedes> with the word in the bubble, persona-<x>-q with "…". hotel-recepcion = Paula, Martin and a receptionist, no words.
import { paula, martin, person, bubble, sans } from "../kit.mjs";

const floor = (wall, ground, y = 262) => `<rect width="480" height="360" fill="${wall}"/><rect y="${y}" width="480" height="${360 - y}" fill="${ground}"/><rect y="${y - 5}" width="480" height="7" fill="#fff"/>`;
const friend = (x, y, s) => person(x, y, s, { hair: "#b5532a", style: "ponytail", shirt: "#e09a2f" });
const lady = (x, y, s) => person(x, y, s, { hair: "#b9bcc4", style: "bun", shirt: "#7d4b8c", glasses: true, old: true });
const sir = (x, y, s) => person(x, y, s, { hair: "#b9bcc4", style: "short", shirt: "#3a4658", glasses: true, moustache: true, old: true });
const light = (x, hy, s) => `<ellipse cx="${x}" cy="${hy + 50 * s}" rx="${104 * s}" ry="${160 * s}" fill="#ffd84a"/>`;
const arrow = (x, hy, s) => `<path transform="translate(${x} ${hy - 78 * s}) scale(${Math.max(s, 0.7)})" d="M0 0 L-24 -26 H-10 V-52 H10 V-26 H24 Z" fill="#e2483a" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>`;
const meant = (list) => list.map(([, ...p]) => light(...p)).join("") + list.map(([draw, ...p]) => draw(...p) + arrow(...p)).join("");
const say = (x, text, sx, hy) => { const w = Math.max(96, text.length * 21 + 50); return bubble(x, 12, w, text, 38, "left", { x: sx + 44, y: hy - 50 }); };
const near = (list, speaker) => floor("#e4f0f7", "#c3d3dc") + speaker + meant(list);
const PEOPLE = {
  nosotras: ["nosotras", (t) => floor("#fdeedd", "#e6c39c") + meant([[friend, 350, 216, 0.78], [paula, 130, 216, 0.78]]) + say(184, t, 134, 222)],
  vosotras: ["vosotras", (t) => near([[paula, 268, 214, 0.68], [friend, 408, 214, 0.68]], martin(78, 214, 0.78)) + say(92, t, 78, 212)],
  usted: ["usted", (t) => near([[sir, 372, 200, 0.82]], paula(100, 196, 0.84)) + say(140, t, 100, 196)],
  ustedes: ["ustedes", (t) => near([[lady, 268, 214, 0.68], [sir, 408, 214, 0.68]], paula(78, 214, 0.78)) + say(92, t, 78, 212)],
};
const key = (x, y) => `<circle cx="${x}" cy="${y}" r="8" fill="none" stroke="#f2c14a" stroke-width="4"/><path d="M${x} ${y + 8} v20 h7 M${x} ${y + 20} h6" stroke="#f2c14a" stroke-width="4" fill="none"/>`;
const bag = (x, y, c) => `<path d="M${x - 14} ${y} v-14 h28 v14" stroke="#6b4a36" stroke-width="6" fill="none"/><rect x="${x - 34}" y="${y}" width="68" height="56" rx="8" fill="${c}"/>`;

export default {
  ...Object.fromEntries(Object.entries(PEOPLE).flatMap(([k, [word, draw]]) => [[`persona-${k}`, draw(word)], [`persona-${k}-q`, draw("…")]])),
  "hotel-recepcion": `${floor("#f6e3cc", "#c9a27c")}<rect x="290" y="26" width="170" height="104" rx="10" fill="#a8623a"/>${[0, 1, 2, 3].flatMap((c) => [0, 1].map((r) => key(316 + c * 39, 46 + r * 44))).join("")}
    <rect x="24" y="24" width="190" height="52" rx="12" fill="#2467b3"/><text x="119" y="61" text-anchor="middle" ${sans} font-weight="700" font-size="32" fill="#fff">HOTEL</text>
    ${person(372, 178, 0.78, { hair: "#2b1d17", style: "bun", shirt: "#c9483a" })}<rect x="280" y="256" width="200" height="104" fill="#8a4d2b"/><rect x="268" y="246" width="212" height="16" rx="5" fill="#c48a5a"/><path d="M296 246 a16 14 0 0 1 32 0 Z" fill="#f2c14a"/><circle cx="312" cy="229" r="4" fill="#c98a1c"/>
    ${paula(76, 180, 0.7)}${martin(192, 180, 0.7)}${bag(40, 300, "#c9483a")}${bag(236, 300, "#3b78c2")}`,
};
