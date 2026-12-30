// A1 · Unidad 1 · Lección 1: greetings and polite words, with no text in the drawing (the card label says the phrase).
import { paula, martin, person, chica, sunRays, face, smile, flat, sad, kitchen, house, stars, bubble } from "../kit.mjs";
import old from "./a1-u01.mjs";

const noText = (svg) => svg.replace(/<text[\s\S]*?<\/text>/g, "");
// Everything of an older scene up to its speech bubble (always drawn last).
const noBubble = (name) => noText(old[name].slice(0, old[name].lastIndexOf('<g>\n    <path d="M')));
const bg = (c, d) => `<rect width="480" height="360" fill="${c}"/><circle cx="436" cy="52" r="30" fill="${d}"/><circle cx="30" cy="190" r="24" fill="${d}"/>`;
const sleeve = (d, c, w = 26) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
const hand = (x, y, c, r = 15) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const heart = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 26 C-44 -4 -34 -34 -14 -34 Q-3 -34 0 -20 Q3 -34 14 -34 C34 -34 44 -4 0 26 Z" fill="#d8402b"/>`;
const cup = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M22 -10 q20 0 18 14 q-2 12 -20 10" stroke="#c0533b" stroke-width="7" fill="none"/><path d="M-26 -18 H26 L20 22 Q18 28 10 28 H-10 Q-18 28 -20 22 Z" fill="#c0533b"/><ellipse cx="0" cy="-18" rx="26" ry="6" fill="#7a4a2c"/><path d="M-9 -30 q-7 -9 1 -18 M9 -30 q-7 -9 1 -18" stroke="#b9a898" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
const gift = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-46" y="-30" width="92" height="72" rx="5" fill="#f9b934"/><rect x="-52" y="-42" width="104" height="24" rx="5" fill="#ffd25e"/><rect x="-9" y="-42" width="18" height="84" fill="#d8402b"/><path d="M0 -42 C-14 -76 -46 -72 -38 -52 Q-32 -42 0 -42 C14 -76 46 -72 38 -52 Q32 -42 0 -42 Z" fill="#d8402b" stroke="#a82e1e" stroke-width="3"/></g>`;
const say = (x, y, w, h, tx, ty) => { const b = Math.min(Math.max(tx, x + 34), x + w - 34);
  return `<path d="M${b - 13} ${y + h - 4} L${tx} ${ty} L${b + 13} ${y + h - 4} Z" fill="#fff" stroke="#e2d3c4" stroke-width="3" stroke-linejoin="round"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="30" fill="#fff" stroke="#e2d3c4" stroke-width="3"/><path d="M${b - 11} ${y + h - 3} H${b + 11}" stroke="#fff" stroke-width="7"/>`; };
const thumb = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-38" y="-6" width="18" height="42" rx="5" fill="#3f6b57"/><path d="M-16 -4 L-2 -36 Q12 -38 10 -20 L8 -8 H28 Q38 -6 35 4 L29 30 Q27 36 18 36 H-16 Z" fill="#e9b48f" stroke="#c98d68" stroke-width="3" stroke-linejoin="round"/></g>`;
const SKIN = "#efbb97", M_SKIN = "#e9b48f", BLUE = "#8fb4e3", GREEN = "#3f6b57";

// The same village in the morning, the afternoon and at night: only the light, the sky and the tower clock change.
const village = (id, { sky, light, hill, hill2, ground, wall, roof, lit, hour, shade = "" }) => {
  const a = (hour / 12) * Math.PI * 2;
  return `<defs><linearGradient id="cielo-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>
    <rect width="480" height="360" fill="url(#cielo-${id})"/>${light}
    <path d="M0 236 Q110 168 236 226 T480 200 V360 H0 Z" fill="${hill}"/><path d="M0 262 Q160 226 300 256 T480 246 V360 H0 Z" fill="${hill2}"/>
    ${house(58, 238, 92, wall, roof, lit)}${house(330, 238, 92, wall, roof, lit)}
    <rect x="204" y="130" width="72" height="178" fill="${wall}"/><path d="M194 132 L240 78 L286 132 Z" fill="${roof}"/><path d="M226 308 V276 Q240 258 254 276 V308 Z" fill="#7a4a2c"/>
    <circle cx="240" cy="176" r="29" fill="#fff" stroke="#5a4636" stroke-width="5"/><path d="M240 176 V155 M240 176 L${240 + Math.sin(a) * 14} ${176 - Math.cos(a) * 14}" stroke="#2b1d17" stroke-width="5" stroke-linecap="round"/>
    <path d="M0 306 Q240 296 480 306 V360 H0 Z" fill="${ground}"/>${shade}`;
};

// One line of the first conversation: Paula on the left, Martin on the right, the bubble points at who speaks.
const turn = (who, text, size = 34) => `${bg("#f6e3d6", "#fbeee4")}${paula(120, 196, 0.95)}${martin(360, 198, 0.95)}
  ${bubble(20, 22, 440, text, size, "left", { x: who === "paula" ? 150 : 330, y: 128 })}`;

export default {
  "charla-hola": turn("paula", "¡Hola!", 44),
  "charla-llamas": turn("martin", "¿Cómo te llamas?"),
  "charla-paula": turn("paula", "Me llamo Paula. ¿Y tú?", 30),
  "charla-martin": turn("martin", "Me llamo Martin."),
  "charla-encantada": turn("paula", "¡Encantada!", 40),
  "charla-encantado": turn("martin", "¡Encantado!", 40),
  "momento-manana": village("manana", { sky: ["#9fd4f2", "#ffe9b8"], hill: "#a9d18e", hill2: "#8cc474", ground: "#c5e0a5", wall: "#fff4e0", roof: "#d0674a", lit: "#bfe3f5", hour: 9,
    light: `${sunRays(96, 186, 52, 74, 14, "#ffc93c", 6)}<circle cx="96" cy="186" r="42" fill="#ffd25e"/><ellipse cx="380" cy="66" rx="42" ry="15" fill="#fff"/><ellipse cx="350" cy="74" rx="28" ry="11" fill="#fff"/>` }),
  "momento-tarde": village("tarde", { sky: ["#f7a35c", "#ffd9a0"], hill: "#c9a25a", hill2: "#b08d4c", ground: "#d9b877", wall: "#fbe0bd", roof: "#b04f36", lit: "#ffe9b0", hour: 5,
    light: `<circle cx="390" cy="110" r="62" fill="#ffcf70" opacity=".5"/><circle cx="390" cy="110" r="42" fill="#f2662e"/><ellipse cx="110" cy="84" rx="50" ry="11" fill="#fbd3b0"/><ellipse cx="150" cy="96" rx="36" ry="8" fill="#fbd3b0"/>` }),
  "momento-noche": village("noche", { sky: ["#18224a", "#3c4a86"], hill: "#2f4460", hill2: "#273a53", ground: "#1f3046", wall: "#7d86ad", roof: "#4b3f62", lit: "#ffd967", hour: 10,
    light: `<path d="M398 46 A38 38 0 1 0 424 84 A30 30 0 1 1 398 46 Z" fill="#fdf1c7"/>${stars([[60, 50], [120, 96], [168, 40], [300, 48], [330, 120], [440, 150], [30, 130], [452, 40]])}` }),
  "dibujo-hola": `${bg("#f6e3d6", "#fbeee4")}${paula(104, 170, 0.98, { arm: "wave" })}${martin(376, 174, 0.98, { arm: "waveLeft" })}`,
  "dibujo-dias": `${kitchen()}${paula(120, 176, 0.98, { arm: "cup" })}${martin(362, 180, 0.98, { arm: "cup" })}`,
  "dibujo-tardes": noBubble("saludo-tardes"),
  "dibujo-noches": noBubble("saludo-noches"),
  "dibujo-luego": noBubble("saludo-luego"),
  "dibujo-adios": noBubble("saludo-adios"),
  "dibujo-que-tal": `${bg("#eaf3fb", "#f7fbff")}${paula(108, 212, 0.9)}${martin(376, 212, 0.9)}
    ${say(112, 14, 256, 88, 160, 142)}${face(168, 58, 30, "#ffd25e", smile, false)}${face(240, 58, 30, "#f3dc8e", flat, false)}${face(312, 58, 30, "#a9c6ec", sad, false)}`,
  "dibujo-encantado": `${bg("#e6f0e4", "#f3f8f1")}${martin(116, 152, 1)}${person(364, 152, 1, { hair: "#8a4a26", style: "bob", shirt: "#d98a1f" })}
    ${sleeve("M150 262 Q186 304 230 282", GREEN, 28)}${sleeve("M330 262 Q294 304 250 282", "#d98a1f", 28)}<ellipse cx="240" cy="280" rx="26" ry="17" fill="${M_SKIN}"/><path d="M230 268 q14 10 11 26" stroke="#c98d68" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    ${sunRays(240, 280, 36, 50, 12, "#f9b934", 5)}`,
  "dibujo-por-favor": `<rect width="480" height="360" fill="#f7ecd9"/><rect y="300" width="480" height="60" fill="#c98f5e"/>
    ${person(372, 168, 0.95, { hair: "#7a3f22", style: "bun", shirt: "#f7f4ee" })}<path d="M334 262 H410 L420 360 H324 Z" fill="#3a3a40"/>
    ${sleeve("M330 262 Q296 300 282 268", "#f7f4ee", 24)}${hand(282, 262, SKIN, 13)}<ellipse cx="272" cy="250" rx="52" ry="9" fill="#8a98a6"/>
    ${paula(112, 196, 0.95)}<rect x="0" y="322" width="250" height="38" rx="8" fill="#a06a47"/>
    ${say(150, 16, 120, 104, 164, 150)}${cup(208, 78, 0.95)}`,
  "dibujo-gracias": `${bg("#fbe6e0", "#fdf3ef")}${paula(112, 196, 0.95, { mood: "happy" })}${martin(372, 196, 0.95)}
    ${gift(240, 276, 0.95)}${sleeve("M334 306 Q318 330 296 304", GREEN)}${hand(292, 298, M_SKIN)}${sleeve("M148 306 Q164 330 184 304", BLUE)}${hand(188, 298, SKIN)}
    ${say(156, 18, 112, 96, 164, 150)}${heart(212, 72, 0.95)}`,
  "dibujo-de-nada": `${bg("#e3f0e8", "#f3f9f5")}${paula(112, 196, 0.95)}${martin(372, 196, 0.95, { mood: "happy" })}
    ${gift(112, 312, 0.8)}${hand(66, 326, SKIN)}${hand(158, 326, SKIN)}
    ${say(212, 18, 112, 96, 320, 150)}${thumb(268, 66, 0.95)}`,
};
