// A1 · Unit 1 · Lesson 12 (los posesivos): posesivo-<mi|tu|su> = the three situations with their phrase in the bubble;
// posesivo-<x>-q = other owners and things with a gap in the bubble; posesivo-viaje = Paula and Martin, each with their own things (no words).
// mi: the speaker has the thing · tu: the listener has it · su: a third person, far away, has it (the speaker talks to Chica).
import { paula, martin, chica, bubble } from "../kit.mjs";
import { THINGS, suitcase } from "./a1-u01.mjs";

const WHO = { paula, martin };
const other = (who) => (who === "paula" ? "martin" : "paula");
const floor = (wall, ground) => `<rect width="480" height="360" fill="${wall}"/><rect y="262" width="480" height="98" fill="${ground}"/><rect y="257" width="480" height="7" fill="#fff"/>`;
const thing = (name, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${THINGS[name][1]}</g>`;
const things = (name, n, x, y, s) => (n === 1 ? thing(name, x, y, s) : [[-46, 8], [46, 8], [0, -34]].map(([dx, dy]) => thing(name, x + dx * s * 1.25, y + dy * s, s * 0.8)).join(""));
const say = (x, y, text, tip) => { const w = text.length * 16 + 44; return bubble(Math.min(x, 470 - w), y, w, text, 30, "left", tip); };

const SCENE = {
  mi: (who, name, n, text) => floor("#fdeedd", "#e6c39c") + WHO[who](130, 176, 0.98) + things(name, n, n === 1 ? 340 : 350, 246, n === 1 ? 1.5 : 1.08) + say(190, 22, text, { x: 196, y: 128 }),
  tu: (who, name, n, text) => floor("#e4f0f7", "#c3d3dc") + WHO[who](108, 186, 0.86) + WHO[other(who)](366, 186, 0.86) + things(name, n, 366, 304, 1) + say(110, 18, text, { x: 158, y: 128 }),
  su: (who, name, n, text) => floor("#e6f1dd", "#bcd6a4") + WHO[other(who)](396, 160, 0.5) + things(name, n, 396, 246, 0.72) + WHO[who](108, 196, 0.98) + chica(238, 354, 0.34) + say(120, 18, text, { x: 168, y: 140 }),
};

export default {
  "posesivo-mi": SCENE.mi("paula", "maleta", 1, "Es mi maleta."),
  "posesivo-tu": SCENE.tu("paula", "maleta", 1, "Es tu maleta."),
  "posesivo-su": SCENE.su("paula", "maleta", 1, "Es su maleta."),
  "posesivo-mi-libro-q": SCENE.mi("martin", "libro", 1, "Es ___ libro."),
  "posesivo-tu-telefono-q": SCENE.tu("martin", "telefono", 1, "Es ___ teléfono."),
  "posesivo-su-mapa-q": SCENE.su("paula", "mapa", 1, "Es ___ mapa."),
  "posesivo-mis-fotos-q": SCENE.mi("paula", "foto", 3, "Son ___ fotos."),
  "posesivo-tus-llaves-q": SCENE.tu("paula", "llave", 3, "Son ___ llaves."),
  "posesivo-sus-libros-q": SCENE.su("martin", "libro", 3, "Son ___ libros."),
  "posesivo-viaje": floor("#fbe6c8", "#d9b48f") + paula(150, 182, 0.86) + martin(352, 182, 0.86)
    + suitcase(72, 292, 2.8, "#c9483a") + thing("mapa", 190, 316, 0.8) + suitcase(296, 326, 1.3, "#3f8f5f") + things("libro", 3, 398, 314, 0.78),
};
