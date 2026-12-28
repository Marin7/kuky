// A1 · Unit 1 · Lesson 15 (tiempo libre): ocio-<x> = someone doing a free-time activity, no words;
// tiempo-libre = Martin asks, Paula answers (phrases in the bubbles); plan-martin = his weekend: sábado / domingo × mañana / tarde.
// Fixed: Martin plays the guitar and football and rides a bike; Paula likes walking, taking photos and films.
import { paula, martin, person, chica, bubble, sunRays, serif } from "../kit.mjs";

const SKIN = "#efbb97", M_SKIN = "#e9b48f", HOODIE = "#3f6b57", P_SHIRT = "#8fb4e3";
const bg = (c) => `<rect width="480" height="360" fill="${c}"/>`;
const floor = (wall, ground, y = 262) => `${bg(wall)}<rect y="${y}" width="480" height="${360 - y}" fill="${ground}"/><rect y="${y - 5}" width="480" height="7" fill="#fff"/>`;
const outside = (y = 270) => `${bg("#bfe4f5")}<rect y="${y}" width="480" height="${360 - y}" fill="#a9cf8a"/>`;
const sun = (x, y, r = 26) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f9b934"/>${sunRays(x, y, r + 8, r + 20, 12, "#f7c64a", 5)}`;
const limb = (d, w, c) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const hand = (x, y, c = SKIN, r = 14) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const note = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><ellipse rx="19" ry="14" transform="rotate(-20)"/><ellipse cx="72" cy="-12" rx="19" ry="14" transform="rotate(-20 72 -12)"/><path d="M11 -4 V-92 L90 -106 V-16 H82 V-78 L19 -67 V-4 Z"/></g>`;
const tree = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-9" y="-70" width="18" height="70" fill="#8a5a3c"/><circle cx="-26" cy="-84" r="32" fill="#5a9a48"/><circle cx="26" cy="-84" r="32" fill="#5a9a48"/><circle cy="-114" r="38" fill="#69aa55"/></g>`;
const whole = (draw, x, hy, s, ground, trousers) => {
  const top = hy + 200 * s, w = 62 * s;
  const leg = (dx) => `<rect x="${x + dx - w / 2}" y="${top}" width="${w}" height="${ground - top - 8 * s}" fill="${trousers}"/><path d="M${x + dx - w / 2 - 6 * s} ${ground} v${-10 * s} q${w / 2} ${-22 * s} ${w + 12 * s} 0 v${10 * s} Z" fill="#33383f"/>`;
  return leg(-42 * s) + leg(42 * s) + draw(x, hy, s);
};
const ball = (x, y, r) => `<g transform="translate(${x} ${y}) scale(${r / 40})"><circle r="40" fill="#fff" stroke="#33383f" stroke-width="4"/><path d="M0 -16 L15 -5 L9 13 H-9 L-15 -5 Z" fill="#33383f"/><path d="M0 -16 V-38 M15 -5 L36 -12 M9 13 L22 32 M-9 13 L-22 32 M-15 -5 L-36 -12" stroke="#33383f" stroke-width="4"/></g>`;
const popcorn = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g fill="#fdf1c7" stroke="#e0c98a" stroke-width="2"><circle cx="-24" cy="-30" r="13"/><circle cx="24" cy="-30" r="13"/><circle cx="-8" cy="-40" r="14"/><circle cx="12" cy="-42" r="13"/><circle cy="-28" r="13"/></g><path d="M-38 -26 H38 L28 40 H-28 Z" fill="#fff"/><path d="M-38 -26 h15 l5 66 h-10 Z M-8 -26 h16 l-2 66 h-12 Z M23 -26 h15 l-10 66 h-10 Z" fill="#d8402b"/></g>`;
const cards = (x, y, s, a, list) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${list.map(([sign, c], i) => `<g transform="rotate(${(i - (list.length - 1) / 2) * 20}) translate(0 -38)"><rect x="-21" y="-30" width="42" height="60" rx="5" fill="#fff" stroke="#b9c4ce" stroke-width="2"/><text y="13" text-anchor="middle" font-size="36" font-family="Arial, sans-serif" fill="${c}">${sign}</text></g>`).join("")}</g>`;
const wheel = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#33383f" stroke-width="9"/>${[0, 45, 90, 135].map((a) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M${-r} 0 H${r}" stroke="#8b959f" stroke-width="2"/>`).join("")}<circle cx="${x}" cy="${y}" r="7" fill="#33383f"/>`;
const bag = (x, y, c, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-16 0 v-14 q16 -24 32 0 v14" stroke="#5d4a3c" stroke-width="5" fill="none"/><path d="M-34 0 H34 L38 78 H-38 Z" fill="${c}"/><circle cy="40" r="13" fill="#fff" opacity=".75"/></g>`;
const cup = (x, y, c) => `<path d="M${x - 15} ${y - 46} h30 l-5 46 h-20 Z" fill="${c}" stroke="#fff" stroke-width="4"/><path d="M${x + 3} ${y - 44} l10 -24" stroke="#d8402b" stroke-width="5" stroke-linecap="round"/>`;

const guitar = `<g transform="translate(222 268) rotate(-24)"><rect x="50" y="-11" width="158" height="22" fill="#6b4329"/><rect x="204" y="-17" width="42" height="34" rx="6" fill="#4c2f1d"/><path d="M-74 0 C-76 -58 -26 -66 -4 -44 C14 -56 62 -46 62 0 C62 46 14 56 -4 44 C-26 66 -76 58 -74 0 Z" fill="#d18a3c" stroke="#a9662a" stroke-width="5"/><circle cx="16" r="20" fill="#4c2f1d"/><rect x="-46" y="-18" width="9" height="36" fill="#4c2f1d"/><path d="M-42 -6 H226 M-42 0 H226 M-42 6 H226" stroke="#fdf1c7" stroke-width="1.6"/></g>`;

const S = {
  "ocio-musica": `${bg("#f3e2f5")}${note(44, 130, 0.8, "#7a5fa0")}${note(366, 110, 0.7, "#d8574a")}${note(382, 268, 0.6, "#3b78c2")}
    ${person(240, 172, 1.08, { hair: "#c98a3a", style: "bob", shirt: "#e09a2f" })}<path d="M170 168 C164 48 316 48 310 168" stroke="#33383f" stroke-width="13" fill="none"/><rect x="154" y="140" width="32" height="62" rx="15" fill="#d8402b"/><rect x="294" y="140" width="32" height="62" rx="15" fill="#d8402b"/>`,
  "ocio-guitarra": `${floor("#fdeedd", "#e6c39c", 300)}${note(44, 120, 0.7, "#d8574a")}${note(366, 90, 0.6, "#3b78c2")}${martin(226, 128, 0.98)}${guitar}
    ${limb("M150 226 Q132 292 206 280", 28, HOODIE)}${hand(220, 274, M_SKIN)}${limb("M302 226 Q350 258 352 226", 28, HOODIE)}${hand(352, 212, M_SKIN)}`,
  "ocio-futbol": `${outside(230)}${sun(60, 56)}<path d="M250 250 V96 H452 V250" stroke="#fff" stroke-width="10" fill="none"/><path d="M280 100 V246 M310 100 V246 M340 100 V246 M370 100 V246 M400 100 V246 M428 100 V246 M254 126 H448 M254 156 H448 M254 186 H448 M254 216 H448" stroke="#fff" stroke-width="2" opacity=".8"/>
    ${limb("M150 248 L136 330", 26, SKIN)}${limb("M184 248 L234 306", 26, SKIN)}${limb("M124 336 H142", 18, "#33383f")}${limb("M236 312 L252 302", 18, "#33383f")}<path d="M120 212 H216 L222 268 H172 L168 250 L162 268 H114 Z" fill="#fff"/>
    ${person(168, 112, 0.6, { hair: "#4a3324", style: "short", shirt: "#d8402b" })}${ball(306, 300, 32)}`,
  "ocio-cartas": `${floor("#e6f3e2", "#b98a5e", 280)}${person(116, 146, 0.86, { hair: "#7a3f22", style: "ponytail", shirt: "#d8574a" })}${person(364, 146, 0.86, { hair: "#33261e", style: "curly", shirt: "#3b78c2" })}
    <rect y="280" width="480" height="80" fill="#a86f45"/><rect y="272" width="480" height="14" fill="#c48a5a"/>${cards(132, 278, 1, 0, [["♥", "#d8402b"], ["♣", "#33383f"], ["♦", "#d8402b"]])}${cards(348, 278, 1, 0, [["♠", "#33383f"], ["♥", "#d8402b"], ["♣", "#33383f"]])}${hand(132, 276)}${hand(348, 276)}${cards(236, 346, 0.7, 6, [["♦", "#d8402b"], ["♠", "#33383f"]])}`,
  "ocio-peliculas": `${floor("#4a5a8c", "#39466f", 300)}<rect x="22" y="36" width="190" height="126" rx="8" fill="#22262c"/><rect x="32" y="46" width="170" height="106" fill="#f7b25a"/><circle cx="158" cy="88" r="22" fill="#fdf1c7"/><path d="M32 152 L80 98 L112 130 L138 110 L202 152 Z" fill="#8a4a3c"/><path d="M70 148 l0 -26 m-9 10 h18" stroke="#22262c" stroke-width="7" stroke-linecap="round"/><circle cx="70" cy="114" r="8" fill="#22262c"/>
    <rect x="126" y="192" width="340" height="150" rx="30" fill="#d8574a"/>${paula(282, 158, 0.8)}${chica(412, 306, 0.34)}<rect x="126" y="298" width="340" height="50" rx="18" fill="#c2473b"/><rect x="112" y="240" width="46" height="108" rx="20" fill="#c2473b"/><rect x="438" y="240" width="40" height="108" rx="20" fill="#c2473b"/>${limb("M214 250 Q206 296 250 292", 24, P_SHIRT)}${popcorn(282, 272, 0.9)}${hand(250, 288)}`,
  "ocio-cine": `${bg("#39466f")}<rect x="50" y="20" width="380" height="196" rx="6" fill="#fff"/><rect x="62" y="32" width="356" height="172" fill="#bfe4f5"/><path d="M62 204 L160 96 L226 166 L286 112 L418 204 Z" fill="#6aa04f"/>${sun(350, 78, 20)}<path d="M110 74 q14 -14 28 0 q14 -14 28 0" stroke="#33383f" stroke-width="5" fill="none"/>
    <path d="M0 0 H34 Q50 130 26 260 H0 Z M480 0 H446 Q430 130 454 260 H480 Z" fill="#b5382b"/>
    ${[[92, "#2b1d17"], [240, "#c98a3a"], [388, "#4a3324"]].map(([x, c]) => `<circle cx="${x}" cy="236" r="33" fill="${c}"/>`).join("")}
    ${[92, 240, 388].map((x) => `<rect x="${x - 60}" y="254" width="120" height="120" rx="22" fill="#d8402b"/><rect x="${x - 46}" y="268" width="92" height="100" rx="14" fill="#b5382b"/>`).join("")}${popcorn(166, 300, 0.85)}`,
  "ocio-deporte": `${floor("#e3edf6", "#8fb7a5", 300)}${person(240, 170, 1, { hair: "#33261e", style: "short", shirt: "#e09a2f" })}<path d="M190 138 Q240 116 290 138 V122 Q240 100 190 122 Z" fill="#d8402b"/>
    ${limb("M160 290 Q84 280 92 190", 30, SKIN)}${limb("M320 290 Q396 280 388 190", 30, SKIN)}${[92, 388].map((x) => `<rect x="${x - 40}" y="162" width="80" height="12" fill="#8b959f"/><rect x="${x - 58}" y="136" width="22" height="64" rx="7" fill="#33383f"/><rect x="${x + 36}" y="136" width="22" height="64" rx="7" fill="#33383f"/>${hand(x, 170, SKIN, 19)}`).join("")}`,
  "ocio-fotos": `${outside(290)}${sun(416, 60)}<path d="M290 290 L380 150 L480 290 Z" fill="#8aa0b4"/><path d="M352 194 L380 150 L410 194 L392 186 L380 200 L366 186 Z" fill="#fff"/>${tree(50, 306, 0.9)}${paula(210, 146, 1.02)}
    ${limb("M124 318 Q112 268 160 252", 28, P_SHIRT)}${limb("M296 318 Q308 268 260 252", 28, P_SHIRT)}<rect x="184" y="206" width="40" height="18" rx="4" fill="#22262c"/><rect x="152" y="218" width="116" height="74" rx="11" fill="#33383f"/><circle cx="210" cy="255" r="29" fill="#8b959f"/><circle cx="210" cy="255" r="20" fill="#22262c"/><circle cx="203" cy="248" r="6" fill="#bfe4f5"/><circle cx="252" cy="231" r="5" fill="#d8402b"/>${hand(154, 256)}${hand(266, 256)}`,
  "ocio-bici": `${outside(290)}${sun(60, 56)}${tree(440, 296, 0.95)}<rect y="318" width="480" height="42" fill="#d9c7a8"/>${wheel(146, 280, 50)}${wheel(324, 280, 50)}
    ${limb("M146 280 L196 208 H296 L228 282 Z M228 282 L190 196 M324 280 L290 180", 9, "#d8402b")}${limb("M172 194 H206", 13, "#33383f")}
    ${limb("M196 196 L250 226 L232 286", 24, "#3d4f6b")}${limb("M230 292 H252", 15, "#33383f")}${martin(204, 84, 0.58)}${limb("M238 158 L286 178", 20, HOODIE)}${hand(292, 178, M_SKIN, 11)}${limb("M290 180 h18", 8, "#33383f")}
    <path d="M162 62 Q164 18 204 18 Q244 18 246 62 Z" fill="#3b78c2"/><path d="M184 24 V52 M204 20 V52 M224 24 V52" stroke="#fff" stroke-width="5"/>`,
  "ocio-pasear": `${outside(236)}${sun(414, 58)}<path d="M200 236 H262 L420 360 H60 Z" fill="#ead9b5"/>${tree(70, 268, 1.1)}${tree(400, 262, 0.95)}<g fill="#d8574a"><circle cx="34" cy="312" r="7"/><circle cx="440" cy="306" r="7"/><circle cx="466" cy="330" r="7"/></g>
    ${whole(paula, 210, 96, 0.6, 340, "#3d4f6b")}<g transform="translate(332 306)"><path d="M-40 -28 Q-60 -50 -48 -64" stroke="#a8703f" stroke-width="9" fill="none" stroke-linecap="round"/><rect x="-44" y="-38" width="76" height="36" rx="17" fill="#a8703f"/><path d="M-32 -8 V24 M-16 -8 V24 M10 -8 V24 M24 -8 V24" stroke="#a8703f" stroke-width="10" stroke-linecap="round"/><circle cx="38" cy="-52" r="23" fill="#a8703f"/><ellipse cx="56" cy="-44" rx="15" ry="10" fill="#d9b28a"/><circle cx="68" cy="-48" r="5" fill="#33261e"/><circle cx="42" cy="-58" r="4" fill="#22262c"/><path d="M22 -70 q-16 12 -6 34 q14 -4 14 -28 Z" fill="#7a4a2c"/><path d="M20 -34 Q32 -26 46 -30" stroke="#d8402b" stroke-width="7" fill="none"/></g><path d="M262 200 Q300 250 350 274" stroke="#d8402b" stroke-width="4" fill="none"/>${hand(262, 200, SKIN, 10)}`,
  "ocio-amigos": `${bg("#fde3c4")}<rect y="270" width="480" height="90" fill="#d9b48a"/><path d="M0 0 H480 V34 q-24 26 -48 0 q-24 26 -48 0 q-24 26 -48 0 q-24 26 -48 0 q-24 26 -48 0 q-24 26 -48 0 q-24 26 -48 0 q-24 26 -48 0 q-24 26 -48 0 q-24 26 -48 0 Z" fill="#3f9b8a"/>
    ${person(240, 142, 0.76, { hair: "#c98a3a", style: "curly", shirt: "#6c5fb0" })}${paula(98, 166, 0.82, { mood: "happy" })}${martin(382, 166, 0.82, { mood: "happy" })}<ellipse cx="240" cy="316" rx="206" ry="34" fill="#fff"/><ellipse cx="240" cy="310" rx="206" ry="32" fill="#f3e6d2"/>${cup(130, 312, "#f28c28")}${cup(240, 304, "#f2b632")}${cup(350, 312, "#f28c28")}`,
  "ocio-compras": `${bg("#cfe8f6")}<rect y="312" width="480" height="48" fill="#cdbfae"/><rect x="236" y="40" width="232" height="272" fill="#f3e0c8"/><rect x="256" y="124" width="192" height="150" fill="#bfe4f5" stroke="#fff" stroke-width="8"/><path d="M228 72 H476 V104 q-15.5 18 -31 0 q-15.5 18 -31 0 q-15.5 18 -31 0 q-15.5 18 -31 0 q-15.5 18 -31 0 q-15.5 18 -31 0 q-15.5 18 -31 0 q-15.5 18 -31 0 Z" fill="#d8574a"/>
    <path d="M318 158 l20 -12 q10 10 20 0 l20 12 l-10 22 l-10 -5 v52 h-40 v-52 l-10 5 Z" fill="#6c5fb0"/><path d="M392 236 h36 q12 0 12 14 h-48 Z" fill="#d8402b"/>
    ${person(140, 116, 0.88, { hair: "#7a3f22", style: "long", shirt: "#3f9b8a" })}${limb("M72 224 L58 268", 25, "#3f9b8a")}${limb("M208 224 L222 268", 25, "#3f9b8a")}${bag(52, 284, "#e77f9b", 0.95)}${bag(228, 284, "#f2b632", 0.95)}${hand(54, 270)}${hand(226, 270)}`,
};

const w = (t, size = 26) => t.length * size * 0.5 + 46;
const cell = (n, x, y) => `<svg x="${x}" y="${y}" width="196" height="147" viewBox="0 0 480 360">${S[n]}</svg><rect x="${x}" y="${y}" width="196" height="147" fill="none" stroke="#fff" stroke-width="5"/>`;
const label = (x, y, t, c) => `<text x="${x}" y="${y}" text-anchor="middle" ${serif} font-weight="700" font-size="28" fill="${c}">${t}</text>`;

export default {
  ...S,
  "tiempo-libre": `${floor("#e6f1dd", "#bcd6a4")}${martin(104, 206, 0.84)}${paula(372, 206, 0.84)}${bubble(8, 12, w("¿Qué te gusta hacer?"), "¿Qué te gusta hacer?", 26, "left", { x: 112, y: 124 })}${bubble(472 - w("Me gusta pasear."), 74, w("Me gusta pasear."), "Me gusta pasear.", 26, "left", { x: 368, y: 142 })}`,
  "plan-martin": `${bg("#3f6b57")}${label(166, 32, "sábado", "#fff")}${label(370, 32, "domingo", "#fff")}
    <circle cx="34" cy="68" r="13" fill="#f9b934"/>${sunRays(34, 68, 17, 24, 10, "#f7c64a", 4)}<text transform="translate(44 148) rotate(-90)" text-anchor="middle" ${serif} font-weight="700" font-size="24" fill="#fff">mañana</text>
    <path d="M14 254 a20 20 0 0 1 40 0 Z" fill="#f59a3c"/><path d="M8 257 H60" stroke="#fff" stroke-width="4"/><text transform="translate(44 314) rotate(-90)" text-anchor="middle" ${serif} font-weight="700" font-size="24" fill="#fff">tarde</text>
    ${cell("ocio-bici", 68, 46)}${cell("ocio-amigos", 272, 46)}${cell("ocio-cine", 68, 202)}${cell("ocio-guitarra", 272, 202)}`,
};
