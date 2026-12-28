// A1 · Unit 1 · Lesson 14 (¿cómo eres? / ¿cómo estás?): ser-<x> = what someone is like (always), no words; the moods of today are estar-<x> (lesson 7).
// como-eres, como-estas = question and answer in bubbles; como-<eres|estas>-<paula|martin>-q = the same with a gap in the question (the name is who answers);
// siempre-alto = Martin, tall in the morning, afternoon and night; hoy-cambia = Martin with three moods on the same day.
// Fixed: Martin is tall and fun; Paula is nice and hard-working.
import { paula, martin, person, bubble, sunRays, stars, serif } from "../kit.mjs";
import { THINGS } from "./a1-u01.mjs";

const WHO = { paula, martin };
const bg = (c) => `<rect width="480" height="360" fill="${c}"/>`;
const floor = (wall, ground, y = 262) => `${bg(wall)}<rect y="${y}" width="480" height="${360 - y}" fill="${ground}"/><rect y="${y - 5}" width="480" height="7" fill="#fff"/>`;
const heart = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 24 C-46 -6 -26 -36 0 -14 C26 -36 46 -6 0 24 Z" fill="#e2483a" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>`;

// A whole person: the usual bust with legs down to the ground.
const whole = (draw, x, hy, s, ground, trousers) => {
  const top = hy + 200 * s, w = 62 * s;
  const leg = (dx) => `<rect x="${x + dx - w / 2}" y="${top}" width="${w}" height="${ground - top - 8 * s}" fill="${trousers}"/><path d="M${x + dx - w / 2 - 6 * s} ${ground} v${-10 * s} q${w / 2} ${-22 * s} ${w + 12 * s} 0 v${10 * s} Z" fill="#33383f"/>`;
  return leg(-42 * s) + leg(42 * s) + draw(x, hy, s);
};
const door = (x, y, w, ground) => `<rect x="${x - 7}" y="${y - 7}" width="${w + 14}" height="${ground - y + 7}" fill="#fff"/><rect x="${x}" y="${y}" width="${w}" height="${ground - y}" fill="#a86f45"/><rect x="${x + w * 0.16}" y="${y + 16}" width="${w * 0.68}" height="${(ground - y) * 0.36}" rx="4" fill="#955f38"/><rect x="${x + w * 0.16}" y="${y + (ground - y) * 0.54}" width="${w * 0.68}" height="${(ground - y) * 0.36}" rx="4" fill="#955f38"/><circle cx="${x + w * 0.12}" cy="${y + (ground - y) * 0.5}" r="${w * 0.05}" fill="#f4c542"/>`;
const arrow = (x, y1, y2, c) => `<path d="M${x} ${y1 + 6} V${y2 - 6} M${x - 15} ${y1 + 20} L${x} ${y1 + 3} L${x + 15} ${y1 + 20} M${x - 15} ${y2 - 20} L${x} ${y2 - 3} L${x + 15} ${y2 - 20}" stroke="${c}" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;

const cake = (x, y, n) => `<ellipse cx="${x}" cy="${y + 72}" rx="92" ry="13" fill="#fff" stroke="#d9c7b5" stroke-width="2"/><rect x="${x - 72}" y="${y}" width="144" height="72" rx="12" fill="#f3b6c4"/><path d="M${x - 72} ${y + 22} V${y + 8} Q${x - 72} ${y - 8} ${x - 54} ${y - 8} H${x + 54} Q${x + 72} ${y - 8} ${x + 72} ${y + 8} V${y + 22} q-12 18 -24 0 q-12 18 -24 0 q-12 18 -24 0 q-12 18 -24 0 q-12 18 -24 0 q-12 18 -24 0 Z" fill="#fff"/>
  <text x="${x}" y="${y - 12}" text-anchor="middle" ${serif} font-weight="700" font-size="96" fill="#d8402b" stroke="#fff" stroke-width="5" paint-order="stroke">${n}</text>${[-26, 26].map((d) => `<path d="M${x + d} ${y - 112} q-12 16 0 24 q12 -8 0 -24 Z" fill="#f7a823"/>`).join("")}`;

// The three moments of a day, side by side.
const DAY = [
  ["#fde3c4", `<circle cx="80" cy="52" r="21" fill="#f59a3c"/>${sunRays(80, 52, 28, 38, 10, "#f7b25a", 4)}`],
  ["#bfe4f5", `<circle cx="80" cy="44" r="23" fill="#f9b934"/>${sunRays(80, 44, 30, 41, 12, "#f7c64a", 4)}`],
  ["#4a5a8c", `${stars([[26, 34], [130, 70], [128, 26], [36, 78]])}<path d="M72 26 a26 26 0 1 0 26 36 a21 21 0 0 1 -26 -36 Z" fill="#fdf1c7"/>`],
];
const day = (ground, inside) => DAY.map(([c, sky], i) => `<svg x="${i * 160}" y="0" width="160" height="360" viewBox="0 0 160 360"><rect width="160" height="360" fill="${c}"/>${sky}<rect y="${ground}" width="160" height="100" fill="#a9cf8a"/>${inside(i)}</svg>`).join("")
  + `<path d="M160 0 V360 M320 0 V360" stroke="#fff" stroke-width="7"/>`;

const talk = (asks, question, answer, mood, wall, ground) => {
  const answers = asks === "paula" ? "martin" : "paula";
  const w = (t) => t.length * 13 + (t.includes("_") ? 76 : 50);
  return floor(wall, ground) + WHO[asks](104, 196, 0.86) + WHO[answers](372, 196, 0.86, { mood })
    + bubble(8, 16, w(question), question, 26, "left", { x: 116, y: 112 }) + bubble(472 - w(answer), 16, w(answer), answer, 26, "left", { x: 362, y: 112 });
};
const ERES = ["#fdeedd", "#e6c39c"], ESTAS = ["#e4f0f7", "#c3d3dc"];

const guest = { hair: "#d9d6d1", style: "bun", shirt: "#a86a9a", old: true };
const shy = { hair: "#4a3324", style: "short", shirt: "#5b8fc7", glasses: true };
const laugh = (x, y, size, r) => `<text x="${x}" y="${y}" text-anchor="middle" transform="rotate(${r} ${x} ${y})" ${serif} font-weight="700" font-size="${size}" fill="#d8402b">¡ja, ja!</text>`;

export default {
  "como-eres": talk("martin", "¿Cómo eres?", "Soy simpática.", null, ...ERES),
  "como-estas": talk("martin", "¿Cómo estás?", "Estoy cansada.", "tired", ...ESTAS),
  "como-eres-paula-q": talk("martin", "¿Cómo ___?", "Soy simpática.", null, ...ERES),
  "como-estas-paula-q": talk("martin", "¿Cómo ___?", "Estoy cansada.", "tired", ...ERES),
  "como-eres-martin-q": talk("paula", "¿Cómo ___?", "Soy divertido.", null, ...ESTAS),
  "como-estas-martin-q": talk("paula", "¿Cómo ___?", "Estoy enfermo.", "sick", ...ESTAS),
  "siempre-alto": day(320, () => door(92, 176, 54, 338) + whole(martin, 46, 146, 0.4, 338, "#3d4f6b")),
  "hoy-cambia": day(300, (i) => martin(80, 200, 0.72, { mood: ["happy", "nervous", "tired"][i] })),
  "ser-alto": floor("#e3edf6", "#c9b08e", 318) + door(290, 112, 116, 336) + whole(martin, 176, 74, 0.64, 336, "#3d4f6b") + arrow(62, 18, 336, "#3b78c2"),
  "ser-baja": floor("#fdf0d9", "#c9b08e", 318) + door(290, 50, 116, 336) + whole((x, y, s) => person(x, y, s, { hair: "#c98a3a", style: "bob", shirt: "#3f9b8a" }), 186, 214, 0.42, 336, "#6c5fb0") + arrow(96, 176, 336, "#d98a1f"),
  "ser-joven": floor("#e6f3e2", "#c9b08e", 300) + person(150, 168, 1, { hair: "#c98a3a", style: "curly", shirt: "#7a6bb5" }) + cake(360, 246, 17),
  "ser-mayor": floor("#ebe7f6", "#c9b08e", 300) + person(150, 168, 1, { hair: "#d9d6d1", style: "bald", shirt: "#7a8f5a", glasses: true, moustache: true, old: true }) + cake(360, 246, 90),
  "ser-simpatica": floor("#fce8ee", "#dcb9a0") + person(366, 196, 0.86, guest) + paula(112, 184, 0.92, { mood: "happy" }) + `<path d="M182 330 Q216 312 226 276" stroke="#8fb4e3" stroke-width="26" fill="none" stroke-linecap="round"/><g transform="translate(248 250) scale(1.05)">${THINGS.mapa[1]}</g><circle cx="204" cy="268" r="14" fill="#efbb97"/>` + heart(240, 96, 1.3) + heart(290, 58, 0.7),
  "ser-timido": floor("#e4e9f2", "#bfae96") + person(66, 150, 0.52, { hair: "#7a3f22", style: "long", shirt: "#d8574a" }) + person(178, 146, 0.52, { hair: "#33261e", style: "short", shirt: "#e09a2f", beard: true })
    + person(338, 176, 1, shy) + `<g fill="#e2483a" opacity=".5"><circle cx="306" cy="194" r="13"/><circle cx="370" cy="194" r="13"/></g><path d="M350 0 H480 V360 H342 Q362 270 346 180 Q336 90 350 0 Z" fill="#6c9a78"/><path d="M384 0 Q374 180 388 360 M424 0 Q416 180 428 360 M460 0 Q454 180 462 360" stroke="#557f61" stroke-width="7" fill="none"/><g fill="#efbb97"><circle cx="350" cy="262" r="11"/><circle cx="349" cy="280" r="11"/><circle cx="350" cy="298" r="11"/></g>`,
  "ser-divertido": `${bg("#fff0c2")}<g>${[[40, 60, "#3b78c2"], [96, 150, "#d8574a"], [430, 210, "#3f8f5f"], [384, 60, "#6c5fb0"], [36, 250, "#3f8f5f"], [446, 110, "#d98a1f"], [150, 40, "#d98a1f"]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="9" fill="${c}"/>`).join("")}</g>${martin(240, 200, 1.02, { mood: "happy" })}
    <path d="M196 128 L244 14 L288 128 Q242 146 196 128 Z" fill="#3b78c2"/><path d="M216 82 L268 76 M204 112 L282 106" stroke="#fdf1c7" stroke-width="9"/><circle cx="244" cy="16" r="14" fill="#f2b632"/><circle cx="240" cy="205" r="14" fill="#e2322a"/><circle cx="235" cy="200" r="4" fill="#fff"/>${laugh(88, 108, 36, -14)}${laugh(394, 150, 40, 12)}`,
  "ser-trabajadora": `${bg("#e3edf6")}<rect x="28" y="34" width="110" height="96" rx="6" fill="#bfe4f5" stroke="#fff" stroke-width="8"/><circle cx="82" cy="80" r="20" fill="#f9b934"/>${paula(240, 134, 0.98)}<rect y="290" width="480" height="70" fill="#b98a5e"/><rect y="284" width="480" height="12" fill="#d3a878"/>
    <path d="M164 200 H316 Q326 200 326 210 V284 H154 V210 Q154 200 164 200 Z" fill="#8b959f"/><circle cx="240" cy="242" r="10" fill="#dfe5ea"/><rect x="138" y="280" width="204" height="10" rx="5" fill="#5d6670"/>
    ${[["#d8574a", 0], ["#3f8f5f", 6], ["#f2b632", -5], ["#3b78c2", 3], ["#6c5fb0", -2]].map(([c, d], i) => `<rect x="${362 + d}" y="${262 - i * 24}" width="94" height="22" rx="3" fill="${c}"/><rect x="${370 + d}" y="${267 - i * 24}" width="86" height="12" fill="#fff"/>`).join("")}
    <g transform="rotate(-4 76 260)"><rect x="34" y="228" width="84" height="58" fill="#fff" stroke="#c9bdb0" stroke-width="2"/><path d="M46 244 H106 M46 256 H106 M46 268 H86" stroke="#8fa1b3" stroke-width="4"/></g>`,
};
