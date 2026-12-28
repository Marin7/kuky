// A1 · Unit 1 · Lesson 13 (el verbo gustar): gustar-<me|te|le> = the three situations with their phrase in the bubble;
// gustar-<x>-q = the same with a gap; gusto-<mucho|si|no> = hearts, no words; gustos-paula-martin = what each one likes (heart) or not (crossed heart);
// comida-<x> = Spanish food; verbo-<x> = someone doing it. No words in the last two groups.
// Tastes are fixed: Paula likes the beach, churros, cats and coffee, not cheese; Martin likes cheese, museums and coffee, not the beach.
import { paula, martin, person, chica, bubble, sunRays, stars, serif } from "../kit.mjs";
import { THINGS, suitcase } from "./a1-u01.mjs";

const WHO = { paula, martin };
const other = (who) => (who === "paula" ? "martin" : "paula");
const bg = (c) => `<rect width="480" height="360" fill="${c}"/>`;
const floor = (wall, ground) => `${bg(wall)}<rect y="262" width="480" height="98" fill="${ground}"/><rect y="257" width="480" height="7" fill="#fff"/>`;
const steam = (x, y) => `<path d="M${x - 12} ${y} q-8 -12 2 -24 M${x + 12} ${y} q-8 -12 2 -24" stroke="#c9bdb0" stroke-width="5" fill="none" stroke-linecap="round"/>`;

// Each thing is drawn around (0, 0), about 110 wide.
const orange = (x, y, r = 25) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f28c28"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.35}" r="${r * 0.22}" fill="#fbc27a"/><path d="M${x} ${y - r + 2} q3 -13 17 -12 q-3 13 -17 12 Z" fill="#5a9a48"/>`;
const churro = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-9" y="-46" width="18" height="86" rx="9" fill="#d18a3c"/><path d="M-3.5 -38 V32 M3.5 -38 V32" stroke="#a9662a" stroke-width="2.5" stroke-linecap="round"/><g fill="#fff"><circle cx="-1" cy="-28" r="1.7"/><circle cx="5" cy="-10" r="1.7"/><circle cx="-5" cy="4" r="1.7"/><circle cx="2" cy="20" r="1.7"/></g></g>`;
export const T = {
  ...Object.fromEntries(["queso", "museo"].map((n) => [n, THINGS[n][1]])),
  cafe: `<ellipse cx="0" cy="40" rx="56" ry="10" fill="#fff" stroke="#d9c7b5" stroke-width="2"/><path d="M36 -6 q28 0 22 20 q-4 14 -28 12" stroke="#d9c7b5" stroke-width="9" fill="none"/>
    <path d="M-40 -18 H40 L32 28 Q30 38 20 38 H-20 Q-30 38 -32 28 Z" fill="#fff" stroke="#d9c7b5" stroke-width="2"/><ellipse cx="0" cy="-18" rx="40" ry="9" fill="#7a4a2c"/>${steam(0, -32)}`,
  paella: `<path d="M-58 0 h-14 q-6 8 4 12 h14 M58 0 h14 q6 8 -4 12 h-14" stroke="#33383f" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="0" cy="10" rx="62" ry="36" fill="#33383f"/><ellipse cx="0" cy="4" rx="58" ry="31" fill="#f4bf3f"/>
    <g fill="#dc9a22"><circle cx="-40" cy="8" r="2.5"/><circle cx="-10" cy="24" r="2.5"/><circle cx="16" cy="-4" r="2.5"/><circle cx="40" cy="14" r="2.5"/><circle cx="-4" cy="-18" r="2.5"/></g>
    <g fill="none" stroke="#ee7550" stroke-width="8" stroke-linecap="round"><path d="M-34 -6 a11 11 0 1 1 14 10"/><path d="M12 18 a11 11 0 1 1 16 6"/><path d="M22 -14 a9 9 0 1 1 13 9"/></g>
    <g fill="#2e3546"><path d="M-14 12 q9 -13 18 0 q-9 9 -18 0 Z"/><path d="M-40 18 q8 -10 16 1 q-8 7 -16 -1 Z"/></g><g fill="#5a9a48"><circle cx="0" cy="-10" r="4"/><circle cx="42" cy="2" r="4"/><circle cx="-12" cy="-20" r="4"/><circle cx="6" cy="27" r="4"/></g>
    <path d="M-6 -4 l18 5 l-4 -14 Z" fill="#f9e25a" stroke="#fff" stroke-width="2"/>`,
  churros: `${churro(-26, -6, -20)}${churro(-8, -12, -5)}${churro(12, -10, 9)}${churro(30, -4, 24)}<path d="M-46 6 H46 L34 52 H-34 Z" fill="#fff" stroke="#d9c7b5" stroke-width="2"/><path d="M-43 18 H43 M-38 36 H38" stroke="#d8574a" stroke-width="5"/>`,
  naranjas: `${orange(-28, 18)}${orange(28, 18)}${orange(0, -22)}`,
  helado: `<path d="M-26 4 H26 L0 60 Z" fill="#dda45a"/><path d="M-16 6 L8 42 M2 6 L15 28 M16 6 L-8 42 M-2 6 L-15 28" stroke="#b57a35" stroke-width="2.5"/><circle cx="-15" cy="-10" r="20" fill="#f49ab0"/><circle cx="15" cy="-10" r="20" fill="#fbf0d2"/><circle cx="0" cy="-34" r="20" fill="#8a5a3c"/><circle cx="4" cy="-57" r="7" fill="#d8402b"/>`,
  gatos: `${chica(-28, 46, 0.25)}${chica(28, 46, 0.25).replaceAll("#9a9ea6", "#e8973f").replaceAll("#6f747c", "#b9652a")}`,
  playa: `<rect x="-56" y="-44" width="112" height="88" rx="10" fill="#a9dcf5"/><circle cx="34" cy="-24" r="12" fill="#f9b934"/><rect x="-56" y="-6" width="112" height="22" fill="#3f9fd0"/><path d="M-56 14 Q0 4 56 14 V34 Q56 44 46 44 H-46 Q-56 44 -56 34 Z" fill="#f5dda4"/>
    <path d="M-20 36 L-12 -22" stroke="#8a5a3c" stroke-width="4" stroke-linecap="round"/><path d="M-46 -12 Q-34 -38 -10 -30 Q16 -28 20 -4 Z" fill="#d8574a"/><path d="M-26 -9 Q-22 -26 -10 -30 Q-2 -22 0 -6 Z" fill="#fff"/>`,
};
const thing = (n, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${T[n]}</g>`;
const heart = (x, y, s, no = false) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 24 C-46 -6 -26 -36 0 -14 C26 -36 46 -6 0 24 Z" fill="${no ? "#8f98a3" : "#e2483a"}" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>${no ? `<path d="M-26 -26 L26 24 M26 -26 L-26 24" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M-26 -26 L26 24 M26 -26 L-26 24" stroke="#c22a20" stroke-width="5" stroke-linecap="round"/>` : ""}</g>`;

const say = (x, y, text, tip) => { const w = text.length * 13.2 + 54; return bubble(Math.max(8, Math.min(x, 472 - w)), y, w, text, 26, "left", tip); };
const SCENE = {
  me: (who, n, text) => floor("#fdeedd", "#e6c39c") + WHO[who](130, 176, 0.98) + thing(n, 350, 232, 1.5) + heart(436, 150, 0.9) + say(150, 20, text, { x: 192, y: 124 }),
  te: (who, n, text) => floor("#e4f0f7", "#c3d3dc") + WHO[who](104, 180, 0.84) + WHO[other(who)](376, 180, 0.84) + thing(n, 240, 306, 0.95) + say(90, 18, text, { x: 152, y: 124 }),
  le: (who, n, text) => floor("#e6f1dd", "#bcd6a4") + WHO[other(who)](340, 164, 0.52) + thing(n, 426, 236, 0.72) + heart(420, 160, 0.6) + WHO[who](104, 200, 0.94) + chica(228, 354, 0.32) + say(40, 18, text, { x: 158, y: 142 }),
};
const taste = (color, who, mood, n, hearts) => bg(color) + WHO[who](138, 170, 1.04, { mood }) + `<circle cx="352" cy="150" r="106" fill="#fff"/><circle cx="244" cy="206" r="13" fill="#fff"/><circle cx="222" cy="222" r="8" fill="#fff"/>` + thing(n, 352, 146, 1.45) + hearts;

const column = (x, who, color, list) => `<rect x="${x}" width="240" height="360" fill="${color}"/>${WHO[who](x + 120, 82, 0.62)}<rect x="${x + 10}" y="196" width="220" height="152" rx="16" fill="#fff"/>`
  + list.map(([n, yes], i) => thing(n, x + 48 + i * 72, 242, 0.56) + heart(x + 48 + i * 72, 312, 0.72, !yes)).join("");

const note = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><ellipse rx="19" ry="14" transform="rotate(-20)"/><ellipse cx="72" cy="-12" rx="19" ry="14" transform="rotate(-20 72 -12)"/><path d="M11 -4 V-92 L90 -106 V-16 H82 V-78 L19 -67 V-4 Z"/></g>`;
const SKIN = "#efbb97";
const limb = (d, w, c) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
// person() with closed eyes
const asleep = (...a) => person(...a).replace(/<ellipse cx="-?18" cy="-10"[^>]*\/>/g, "").replace(/<circle cx="[^"]*" cy="-11.5"[^>]*\/>/g, "")
  .replace(/<path d="M-24 -13[^>]*\/>/, "").replace(/<\/g>\s*$/, `${limb("M-25 -10 Q-18 -4 -11 -10 M11 -10 Q18 -4 25 -10", 3.5, "#3b2418")}</g>`);
const reader = { hair: "#7a3f22", style: "bob", shirt: "#3f9b8a", glasses: true };
const cook = { hair: "#33261e", style: "short", shirt: "#ffffff", moustache: true };

export default {
  "gustar-me": SCENE.me("paula", "cafe", "Me gusta el café."),
  "gustar-te": SCENE.te("paula", "cafe", "¿Te gusta el café?"),
  "gustar-le": SCENE.le("paula", "cafe", "A Martin le gusta el café."),
  "gustar-me-museos-q": SCENE.me("martin", "museo", "___ gustan los museos."),
  "gustar-te-paella-q": SCENE.te("martin", "paella", "¿___ gusta la paella?"),
  "gustar-le-queso-q": SCENE.le("paula", "queso", "A Martin ___ gusta el queso."),
  "gustar-me-churros-q": SCENE.me("paula", "churros", "___ gustan los churros."),
  "gustar-te-naranjas-q": SCENE.te("paula", "naranjas", "¿___ gustan las naranjas?"),
  "gustar-le-gatos-q": SCENE.le("martin", "gatos", "A Paula ___ gustan los gatos."),
  "gusto-mucho": taste("#fff0c2", "martin", "happy", "queso", heart(280, 296, 1) + heart(352, 306, 1.25) + heart(424, 296, 1)),
  "gusto-si": taste("#e3eed8", "martin", null, "queso", heart(352, 300, 1.1)),
  "gusto-no": taste("#dbe4ec", "paula", "sad", "queso", heart(352, 300, 1.2, true)),
  "gustos-paula-martin": column(0, "paula", "#cfe0f5", [["playa", 1], ["churros", 1], ["queso", 0]]) + column(240, "martin", "#cfe5d3", [["queso", 1], ["museo", 1], ["playa", 0]]),
  "comida-paella": bg("#dcebf5") + thing("paella", 240, 180, 2.7),
  "comida-churros": bg("#f6e3d6") + thing("churros", 240, 180, 2.7),
  "comida-naranjas": bg("#dff0dc") + thing("naranjas", 240, 180, 2.7),
  "comida-helado": bg("#dff1f5") + thing("helado", 240, 182, 2.5),
  "verbo-viajar": `${bg("#bfe4f5")}<rect y="280" width="480" height="80" fill="#a9cf8a"/><g transform="translate(350 88) scale(1.6)">${THINGS.avion[1]}</g>${person(160, 172, 0.94, { hair: "#c98a3a", style: "ponytail", shirt: "#e77f9b" })}${suitcase(340, 308, 2.7, "#c9483a")}`,
  "verbo-bailar": `${bg("#f3e2f5")}<ellipse cx="240" cy="338" rx="150" ry="16" fill="#d9bfe0"/>${note(50, 130, 0.8, "#7a5fa0")}${note(368, 250, 0.7, "#d8574a")}
    ${limb("M222 270 L206 330 H188", 15, SKIN)}${limb("M262 270 L292 318 L312 308", 15, SKIN)}
    ${limb("M196 166 Q140 150 142 78", 18, "#d8402b")}${limb("M284 166 Q344 160 350 84", 18, "#d8402b")}<circle cx="142" cy="68" r="11" fill="${SKIN}"/><circle cx="350" cy="74" r="11" fill="${SKIN}"/>
    ${person(240, 96, 0.62, { hair: "#2b1d17", style: "bun", shirt: "#d8402b" })}<path d="M180 212 H300 L346 286 Q318 304 294 288 Q268 306 240 290 Q212 306 186 288 Q162 304 134 286 Z" fill="#d8402b"/><path d="M160 262 Q240 286 320 262" stroke="#fff" stroke-width="6" fill="none"/>`,
  "verbo-leer": `${bg("#f3e6d2")}<rect y="300" width="480" height="60" fill="#b98a5e"/>${person(240, 126, 1.02, reader)}
    <path d="M240 236 Q190 206 118 222 V322 Q190 306 240 334 Z" fill="#fff" stroke="#3b78c2" stroke-width="7" stroke-linejoin="round"/><path d="M240 236 Q290 206 362 222 V322 Q290 306 240 334 Z" fill="#fff" stroke="#3b78c2" stroke-width="7" stroke-linejoin="round"/>
    ${limb("M140 246 Q184 238 220 254 M140 268 Q184 260 220 276 M140 290 Q184 282 220 298 M340 246 Q296 238 260 254 M340 268 Q296 260 260 276 M340 290 Q296 282 260 298", 4, "#b9c4ce")}<circle cx="116" cy="284" r="15" fill="${SKIN}"/><circle cx="364" cy="284" r="15" fill="${SKIN}"/>`,
  "verbo-cocinar": `${bg("#fbe6c8")}${person(200, 146, 0.92, cook)}<path d="M150 96 V66 Q118 50 140 26 Q158 8 176 20 Q200 -2 224 20 Q246 8 262 28 Q280 52 250 66 V96 Q200 84 150 96 Z" fill="#fff" stroke="#d9c7b5" stroke-width="3"/>
    <rect y="296" width="480" height="64" fill="#8b959f"/><rect y="290" width="480" height="10" fill="#5d6670"/>${limb("M264 244 Q300 262 322 226", 26, "#fff")}${limb("M326 212 L356 172", 8, "#8a5a3c")}<circle cx="324" cy="216" r="14" fill="${SKIN}"/>
    <path d="M286 226 H436 V278 Q436 292 420 292 H302 Q286 292 286 278 Z" fill="#d8574a"/><ellipse cx="361" cy="226" rx="75" ry="14" fill="#f4bf3f" stroke="#b5382b" stroke-width="5"/><path d="M286 246 h-18 M436 246 h18" stroke="#b5382b" stroke-width="11" stroke-linecap="round"/>${steam(400, 196)}${steam(400, 160)}`,
  "verbo-dormir": `${bg("#4a5a8c")}${stars([[60, 60], [150, 36], [420, 150], [300, 40], [230, 70]])}<path d="M96 40 a40 40 0 1 0 40 54 a32 32 0 0 1 -40 -54 Z" fill="#fdf1c7"/>
    <rect x="60" y="130" width="360" height="190" rx="20" fill="#8a5a3c"/><rect x="130" y="150" width="220" height="110" rx="30" fill="#fff"/>${asleep(240, 196, 0.8, { hair: "#c98a3a", style: "curly", shirt: "#9fc3e6" })}
    <path d="M50 270 Q240 238 430 270 V360 H50 Z" fill="#e0a93a"/><path d="M50 270 Q240 238 430 270 V292 Q240 260 50 292 Z" fill="#fff"/>${[[312, 150, 34], [340, 122, 44], [312, 92, 54]].map(([x, y, s]) => `<text x="${x}" y="${y}" ${serif} font-weight="700" font-size="${s}" fill="#e8ecff">z</text>`).join("")}`,
  "verbo-nadar": `${bg("#bfe4f5")}${sunRays(400, 66, 42, 58, 12, "#f7c64a", 6)}<circle cx="400" cy="66" r="33" fill="#f9b934"/><rect y="180" width="480" height="180" fill="#3f9fd0"/>
    ${person(230, 176, 0.86, { hair: "#33261e", style: "short", shirt: SKIN })}${limb("M298 268 Q360 214 336 146", 26, SKIN)}<circle cx="334" cy="134" r="16" fill="${SKIN}"/>
    <path d="M0 256 q30 -22 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 V360 H0 Z" fill="#2f8bc0"/>${limb("M0 256 q30 -22 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0", 6, "#e6f5fc")}${limb("M40 312 q18 -12 36 0 t36 0 M300 320 q18 -12 36 0 t36 0", 5, "#8fcbe8")}`,
};
