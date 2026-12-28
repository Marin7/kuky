// A1 · Unit 1 · Lesson 17 (los demostrativos): the speaker talks to the other person about a thing in one of three places:
// aquí = next to the speaker · ahí = next to the listener · allí = on the hill, far from both.
// demostrativo-<este|ese|aquel> = with the phrase in the bubble; demostrativo-<x>-q = gap in the bubble;
// demostrativo-lugares = the three places with their names; demostrativo-quien = Paula, Martin and their things (no words).
import { paula, martin, bubble, sans } from "../kit.mjs";
import { THINGS } from "./a1-u01.mjs";

const COLOR = { aqui: "#3f8a45", ahi: "#e08a1e", alli: "#3b78c2" };
const field = `<rect width="480" height="360" fill="#d3ebf7"/><path d="M96 232 Q240 118 384 232 Z" fill="#a9d08e"/><path d="M0 226 Q240 200 480 226 V360 H0 Z" fill="#c4dfa6"/>`;
const thing = (name, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${THINGS[name][1]}</g>`;
const things = (name, n, x, y, s) => (n === 1 ? thing(name, x, y, s) : [[-38, 10], [38, 10], [0, -26]].map(([dx, dy]) => thing(name, x + dx * s, y + dy * s, s * 0.68)).join(""));
const spot = (x, y, rx, color) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx * 0.24}" fill="${color}" opacity=".85"/>`;
const NEAR = { paula: 172, martin: 308 };

function put(name, n, place, who) {
  if (place === "alli") return spot(240, 178, 40, COLOR.alli) + things(name, n, 240, 148, 0.58);
  const x = NEAR[(place === "aqui") === (who === "paula") ? "paula" : "martin"];
  return spot(x, 338, 60, COLOR[place]) + things(name, n, x, 292, 0.95);
}
const people = paula(78, 206, 0.74) + martin(402, 206, 0.74);

function scene(who, name, n, place, text) {
  const w = text.length * 16 + 44, left = who === "paula";
  return field + people + put(name, n, place, who) + bubble(left ? 24 : 456 - w, 14, w, text, 30, "left", { x: left ? 112 : 368, y: 134 });
}
const label = (x, y, text, color) => `<rect x="${x - 44}" y="${y - 24}" width="88" height="36" rx="18" fill="${color}"/><text x="${x}" y="${y + 3}" text-anchor="middle" ${sans} font-weight="700" font-size="26" fill="#fff">${text}</text>`;

export default {
  "demostrativo-lugares": field + people + ["aqui", "ahi", "alli"].map((p) => put("libro", 1, p, "paula")).join("")
    + label(172, 236, "aquí", COLOR.aqui) + label(308, 236, "ahí", COLOR.ahi) + label(240, 98, "allí", COLOR.alli),
  "demostrativo-este": scene("paula", "libro", 1, "aqui", "Este libro"),
  "demostrativo-ese": scene("paula", "libro", 1, "ahi", "Ese libro"),
  "demostrativo-aquel": scene("paula", "libro", 1, "alli", "Aquel libro"),
  "demostrativo-este-telefono-q": scene("paula", "telefono", 1, "aqui", "___ teléfono"),
  "demostrativo-esa-maleta-q": scene("martin", "maleta", 1, "ahi", "___ maleta"),
  "demostrativo-aquel-hotel-q": scene("paula", "hotel", 1, "alli", "___ hotel"),
  "demostrativo-estas-llaves-q": scene("martin", "llave", 3, "aqui", "___ llaves"),
  "demostrativo-esos-libros-q": scene("paula", "libro", 3, "ahi", "___ libros"),
  "demostrativo-aquellas-casas-q": scene("martin", "casa", 3, "alli", "___ casas"),
  "demostrativo-quien": field + people + thing("mapa", 172, 300, 0.95) + things("libro", 3, 308, 298, 1.05) + thing("hotel", 240, 138, 0.8),
};
