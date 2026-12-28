// A1 · Unit 1 · Lesson 11 (mi casa): casa-<room> = rooms, mueble-<x> = one thing, muebles-<x> = several (to count),
// chica-<room> = Chica in a room, casa-plano-<x> = the whole house cut open. No words except in casa-plano and casa-loca.
import { chica, sunRays, sans } from "../kit.mjs";

const R = (x, y, w, h, f, r = 0, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${more}/>`;
// Every thing is drawn around (0, 0) = the middle of its bottom edge.
const at = (thing, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${thing}</g>`;

const WOOD = "#b77d4f", WOOD_D = "#8a5a3c", WOOD_L = "#d09a68";
const T = {
  sofa: `${R(-108, -10, 14, 12, WOOD_D)}${R(94, -10, 14, 12, WOOD_D)}${R(-100, -112, 200, 84, "#d9674e", 20)}${R(-90, -58, 90, 32, "#ee8a70", 8)}${R(0, -58, 90, 32, "#ee8a70", 8)}${R(-120, -30, 240, 22, "#c0533b", 8)}${R(-126, -78, 36, 70, "#c9563f", 14)}${R(90, -78, 36, 70, "#c9563f", 14)}<rect x="-78" y="-92" width="40" height="40" rx="7" fill="#f9d46c" transform="rotate(-10 -58 -72)"/>`,
  tele: `${R(-100, -34, 200, 30, WOOD, 4)}${R(-88, -6, 10, 8, WOOD_D)}${R(78, -6, 10, 8, WOOD_D)}${R(-3, -34, 6, 30, WOOD_D)}${R(-26, -42, 52, 8, "#33383f", 3)}${R(-8, -54, 16, 14, "#33383f")}${R(-92, -162, 184, 110, "#23272d", 8)}${R(-84, -154, 168, 94, "#7cc4ec", 3)}<circle cx="48" cy="-130" r="13" fill="#f9d046"/><path d="M-84 -80 L-40 -124 L-6 -88 L24 -112 L84 -72 V-60 H-84 Z" fill="#5fa05a"/>`,
  mesa: `${R(-92, -84, 14, 84, WOOD_D)}${R(78, -84, 14, 84, WOOD_D)}${R(-86, -84, 172, 16, WOOD)}${R(-110, -98, 220, 18, WOOD_L, 6)}`,
  silla: `${R(-38, -146, 11, 146, WOOD_D, 3)}${R(-38, -146, 72, 16, WOOD, 6)}${R(-38, -116, 72, 12, WOOD, 4)}${R(23, -146, 11, 146, WOOD_D, 3)}${R(-46, -72, 92, 16, "#e0a45e", 6)}${R(-44, -58, 11, 58, WOOD, 3)}${R(33, -58, 11, 58, WOOD, 3)}`,
  cama: `${R(-128, -118, 16, 118, WOOD_D, 5)}${R(112, -74, 16, 74, WOOD_D, 5)}${R(-116, -36, 232, 20, WOOD)}${R(-114, -62, 228, 30, "#fff", 8)}${R(-106, -84, 66, 28, "#eaf1fa", 12, 'stroke="#c4d3e6" stroke-width="2"')}<path d="M-34 -70 Q40 -82 114 -66 V-26 H-34 Z" fill="#5b8fd0"/><path d="M-34 -70 Q-10 -75 -2 -75 V-26 H-34 Z" fill="#a9c6ec"/>`,
  armario: `${R(-72, -8, 14, 8, WOOD_D)}${R(58, -8, 14, 8, WOOD_D)}${R(-82, -214, 164, 208, WOOD, 6)}${R(-90, -222, 180, 14, WOOD_D, 5)}${R(-74, -200, 70, 194, WOOD_L, 4)}${R(4, -200, 70, 194, WOOD_L, 4)}${R(-66, -190, 54, 80, WOOD, 3, 'opacity=".45"')}${R(12, -190, 54, 80, WOOD, 3, 'opacity=".45"')}<circle cx="-13" cy="-96" r="5" fill="#5e3b26"/><circle cx="13" cy="-96" r="5" fill="#5e3b26"/>`,
  lampara: `${R(-38, -10, 76, 10, "#5a5f68", 5)}${R(-4, -150, 8, 142, "#5a5f68")}<circle cx="0" cy="-146" r="58" fill="#ffe89a" opacity=".5"/><path d="M-30 -202 H30 L54 -136 H-54 Z" fill="#f7b23c"/><path d="M-54 -136 H54 L51 -145 H-51 Z" fill="#e0932a"/>`,
  nevera: `${R(-48, -6, 14, 6, "#6d757e")}${R(34, -6, 14, 6, "#6d757e")}${R(-60, -208, 120, 204, "#e3ebf1", 12, 'stroke="#a9b7c2" stroke-width="3"')}<path d="M-60 -138 H60" stroke="#a9b7c2" stroke-width="4"/>${R(-48, -186, 8, 36, "#8b98a3", 4)}${R(-48, -122, 8, 56, "#8b98a3", 4)}${R(6, -112, 30, 24, "#f9d46c", 2)}<circle cx="22" cy="-172" r="8" fill="#d8402b"/>`,
  horno: `${R(-70, -140, 140, 140, "#cfd6dc", 8)}${R(-70, -140, 140, 32, "#5a626b", 8)}${[-46, -20, 20, 46].map((x) => `<circle cx="${x}" cy="-124" r="8" fill="#f4f4f4"/>`).join("")}${R(-54, -96, 108, 8, "#5a626b", 4)}${R(-54, -80, 108, 62, "#33383f", 6)}${R(-46, -72, 92, 46, "#f08a34", 4)}<path d="M-24 -34 Q-24 -60 0 -60 Q24 -60 24 -34 Z" fill="#b8692c"/>${R(-40, -35, 80, 5, "#33383f")}`,
  ducha: `${R(-76, -14, 152, 14, "#f4f7f9", 6, 'stroke="#a9b7c2" stroke-width="2"')}${R(-70, -226, 140, 212, "#bfe3ee", 4, 'opacity=".6" stroke="#8fb8c6" stroke-width="3"')}<path d="M44 -60 V-204 Q44 -214 34 -214 H2 V-196" stroke="#7d8a95" stroke-width="8" fill="none"/><path d="M-26 -178 Q-24 -196 2 -196 Q28 -196 30 -178 Z" fill="#7d8a95"/><path d="M-20 -168 L-30 -34 M-6 -168 L-10 -34 M10 -168 L12 -34 M24 -168 L32 -34" stroke="#3f9fd0" stroke-width="5" stroke-dasharray="14 12" stroke-linecap="round"/><circle cx="44" cy="-80" r="10" fill="#d8402b"/>`,
  espejo: `<ellipse cx="0" cy="-92" rx="66" ry="88" fill="#d9a441"/><ellipse cx="0" cy="-92" rx="54" ry="76" fill="#cfe9f4"/><path d="M-30 -76 L16 -136 M-14 -58 L32 -118" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`,
  ventana: `${R(-82, -170, 164, 160, "#fff", 6, 'stroke="#c9b8a4" stroke-width="3"')}${R(-70, -158, 140, 136, "#a9dcf4")}<circle cx="36" cy="-126" r="17" fill="#f9c634"/><path d="M-70 -56 Q-30 -84 6 -58 T70 -62 V-22 H-70 Z" fill="#8cc46a"/>${R(-4, -158, 8, 136, "#fff")}${R(-70, -94, 140, 8, "#fff")}${R(-94, -14, 188, 14, "#e0cfb8", 4)}`,
  lavabo: `${R(-12, -60, 24, 60, "#dfe7ec")}<path d="M-54 -84 H54 Q50 -46 0 -46 Q-50 -46 -54 -84 Z" fill="#fff" stroke="#b7c5cf" stroke-width="2"/><path d="M0 -84 V-104 H18 V-96" stroke="#7d8a95" stroke-width="7" fill="none"/>`,
  planta: `<path d="M0 -40 Q-44 -70 -36 -112 Q-4 -92 0 -40 Q4 -104 34 -122 Q48 -74 0 -40 Q-2 -120 0 -140 Q18 -96 0 -40" fill="#5fa05a"/><path d="M-26 -44 H26 L20 0 H-20 Z" fill="#c0533b"/>`,
  arbol: `${R(-12, -90, 24, 90, WOOD_D)}<circle cx="-36" cy="-116" r="42" fill="#5fa05a"/><circle cx="36" cy="-116" r="42" fill="#5fa05a"/><circle cx="0" cy="-154" r="50" fill="#6fb365"/>${[[-40, -120], [20, -150], [38, -106], [-8, -112]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#e2483a"/>`).join("")}`,
  flor: `<path d="M0 0 V-34" stroke="#3f8a45" stroke-width="5"/>${[0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-52" r="9" fill="#e86a92" transform="rotate(${a} 0 -42)"/>`).join("")}<circle cx="0" cy="-42" r="7" fill="#f9d046"/>`,
};

const sky = `${R(0, 0, 480, 360, "#bfe4f5")}${sunRays(70, 64, 36, 50, 12, "#f7c64a", 5)}<circle cx="70" cy="64" r="28" fill="#f9b934"/>`;
const inside = (wall, floor) => `${R(0, 0, 480, 360, wall)}${R(0, 270, 480, 90, floor)}${R(0, 264, 480, 8, "#fff")}`;
const tiled = `${R(0, 0, 480, 270, "#d5ecef")}<path d="${Array.from({ length: 6 }, (_, i) => `M0 ${45 * i} H480`).join(" ")} ${Array.from({ length: 10 }, (_, i) => `M${48 * i + 24} 0 V270`).join(" ")}" stroke="#fff" stroke-width="3"/>${R(0, 270, 480, 90, "#9fb9c4")}${R(0, 264, 480, 8, "#fff")}`;
const worktop = (x, w) => `${R(x, 186, w, 118, "#7fa88f")}${R(x - 4, 176, w + 8, 14, "#f4efe6", 3)}${R(x + 10, 200, w / 2 - 15, 92, "#94bba3", 4)}${R(x + w / 2 + 5, 200, w / 2 - 15, 92, "#94bba3", 4)}`;
const rail = `${R(0, 206, 480, 10, "#4c5660")}${Array.from({ length: 13 }, (_, i) => R(8 + i * 38, 214, 6, 70, "#4c5660")).join("")}`;

// Backdrops (what always stays) and the furniture of each room.
const BACK = {
  salon: `${inside("#fbe6c8", "#c98f5e")}<ellipse cx="240" cy="322" rx="200" ry="26" fill="#8fb4e3"/>`,
  cocina: `${inside("#fdf1d8", "#d8b48c")}${R(170, 24, 200, 74, "#7fa88f", 5)}${R(178, 32, 88, 58, "#94bba3", 4)}${R(274, 32, 88, 58, "#94bba3", 4)}`,
  dormitorio: inside("#d9d3ee", "#c99a70"),
  bano: tiled,
  terraza: `${sky}<g fill="#e8c9a4">${R(300, 120, 60, 100, "#e2b48c")}${R(366, 90, 70, 130, "#d99f7c")}${R(200, 140, 90, 80, "#ecc9a0")}</g>${rail}${R(0, 280, 480, 80, "#d9926a")}<path d="M0 306 H480 M0 334 H480 M80 280 V360 M200 280 V360 M320 280 V360 M430 280 V360" stroke="#c27c56" stroke-width="3"/>`,
  jardin: `${sky}${Array.from({ length: 12 }, (_, i) => `<path d="M${i * 42 + 2} 250 V172 L${i * 42 + 17} 156 L${i * 42 + 32} 172 V250 Z" fill="#fff"/>`).join("")}${R(0, 194, 480, 9, "#f1ebe0")}${R(0, 230, 480, 130, "#8cc46a")}`,
};
const parasol = `${R(-5, -230, 10, 230, "#8a5a3c")}<path d="M-120 -176 Q-100 -250 0 -254 Q100 -250 120 -176 Z" fill="#f7b23c"/><path d="M-42 -176 Q-36 -240 0 -254 Q36 -240 42 -176 Z" fill="#fff3d6"/>`;
const THINGS = {
  salon: at(T.lampara, 60, 290, 1.05) + at(T.sofa, 190, 318, 1.02) + at(T.ventana, 190, 176, 0.86) + at(T.tele, 398, 300, 0.76),
  cocina: at(T.nevera, 84, 306, 1.1) + worktop(170, 100) + at(T.horno, 344, 304, 0.92) + `${R(196, 146, 44, 30, "#d8402b", 5)}${R(186, 140, 64, 8, "#8e2a1c", 4)}` + R(412, 186, 80, 118, "#94bba3") + R(410, 176, 80, 14, "#f4efe6"),
  dormitorio: at(T.cama, 176, 322, 1.12) + at(T.ventana, 210, 170, 0.8) + at(T.armario, 390, 312, 0.98),
  bano: at(T.ducha, 104, 312, 1.12) + at(T.espejo, 290, 176, 0.78) + at(T.lavabo, 290, 312, 1.15) + `${R(386, 178, 70, 8, "#7d8a95", 4)}${R(396, 184, 50, 66, "#f08a70", 3)}`,
  terraza: at(parasol, 220, 330, 1.1) + at(T.mesa, 220, 334, 0.78) + at(T.silla, 84, 336, 0.9) + at(T.planta, 420, 330, 1),
  jardin: at(T.arbol, 350, 306, 1.25) + [50, 100, 150, 200].map((x, i) => at(T.flor, x, 316 + (i % 2) * 22, 1.15)).join(""),
};
const CAT = { salon: [300, 344], cocina: [250, 346], dormitorio: [290, 346], bano: [390, 346], terraza: [320, 344], jardin: [250, 344] };
const room = (r) => BACK[r] + THINGS[r];

// The house cut open: 3 x 2 rooms.
const PLAN = [["dormitorio", 30, 98], ["bano", 172, 98], ["terraza", 314, 98], ["salon", 30, 216], ["cocina", 172, 216], ["jardin", 314, 216]];
const plan = (draw, tag) => `${R(0, 0, 480, 360, "#dff1fa")}${R(0, 326, 480, 34, "#a8cf8a")}
  <path d="M12 92 L172 14 L332 92 Z" fill="#c0533b"/>${R(246, 22, 24, 46, "#a5452f")}${R(22, 90, 296, 240, "#f6efe4")}${R(308, 90, 150, 240, "#f6efe4")}
  ${PLAN.map(([r, x, y]) => `<svg x="${x}" y="${y}" width="138" height="104" viewBox="0 0 480 360">${draw(r)}</svg>`).join("")}
  ${PLAN.map(([r, x, y], i) => tag(r, x + 69, y + 104, i + 1)).join("")}`;
const NAME = { salon: "el salón", cocina: "la cocina", dormitorio: "el dormitorio", bano: "el baño", terraza: "la terraza", jardin: "el jardín" };
const nameTag = (r, x, y) => `${R(x - 56, y - 14, 112, 24, "#fff", 12, 'stroke="#b5381f" stroke-width="2"')}<text x="${x}" y="${y + 4}" text-anchor="middle" ${sans} font-weight="700" font-size="16" fill="#b5381f">${NAME[r]}</text>`;
const numTag = (r, x, y, n) => `<circle cx="${x}" cy="${y - 4}" r="17" fill="#b5381f" stroke="#fff" stroke-width="3"/><text x="${x}" y="${y + 3}" text-anchor="middle" ${sans} font-weight="700" font-size="20" fill="#fff">${n}</text>`;
const CRAZY = {
  dormitorio: at(T.ventana, 100, 170, 0.8) + at(T.horno, 240, 316, 1.5),
  bano: at(T.espejo, 400, 180, 0.8) + at(T.sofa, 220, 316, 1.4),
  terraza: at(T.planta, 430, 330, 1) + at(T.cama, 220, 326, 1.4),
  salon: at(T.lampara, 60, 290, 1.05) + at(T.ducha, 250, 320, 1.25),
  cocina: at(T.armario, 260, 320, 1.2),
  jardin: at(T.arbol, 390, 300, 1.1) + at(T.nevera, 200, 330, 1.3),
};

const show = (thing, s, y = 316, c = "#f3e9da") => `${R(0, 0, 480, 360, c)}<ellipse cx="240" cy="${y}" rx="170" ry="16" fill="#000" opacity=".08"/>${at(thing, 240, y, s)}`;
const hang = (thing, s, y, c) => `${R(0, 0, 480, 360, c)}${at(thing, 240, y, s)}`;
const many = (thing, spots, s, c) => `${R(0, 0, 480, 360, c)}${spots.map(([x, y]) => at(thing, x, y, s)).join("")}`;

export default {
  ...Object.fromEntries(Object.keys(BACK).map((r) => [`casa-${r}`, room(r)])),
  ...Object.fromEntries(Object.keys(BACK).map((r) => [`chica-${r}`, room(r) + chica(CAT[r][0], CAT[r][1], 0.36)])),
  "casa-plano": plan(room, nameTag),
  "casa-plano-numeros": plan(room, numTag),
  "casa-loca": plan((r) => BACK[r] + CRAZY[r], nameTag),
  "mueble-sofa": show(T.sofa, 1.5, 290), "mueble-television": show(T.tele, 1.6, 316), "mueble-mesa": show(T.mesa, 1.6, 270), "mueble-silla": show(T.silla, 1.85),
  "mueble-cama": show(T.cama, 1.5, 280), "mueble-armario": show(T.armario, 1.3, 326), "mueble-lampara": show(T.lampara, 1.4, 324), "mueble-nevera": show(T.nevera, 1.4, 326),
  "mueble-horno": show(T.horno, 1.85, 312), "mueble-ducha": show(T.ducha, 1.3, 328), "mueble-espejo": hang(T.espejo, 1.7, 340, "#d5ecef"), "mueble-ventana": hang(T.ventana, 1.75, 336, "#fbe6c8"),
  "muebles-sillas": many(T.silla, [[70, 260], [184, 260], [298, 260], [412, 260]], 1.05, "#f3e9da"),
  "muebles-camas": many(T.cama, [[125, 250], [355, 250]], 0.82, "#d9d3ee"),
  "muebles-lamparas": many(T.lampara, [[90, 290], [240, 290], [390, 290]], 1.05, "#efe3f0"),
  "muebles-ventanas": many(T.ventana, [[95, 170], [240, 170], [385, 170], [168, 340], [312, 340]], 0.72, "#fbe6c8"),
  "muebles-mesas": many(T.mesa, [[125, 160], [355, 160], [240, 310]], 0.9, "#e4efe0"),
  "muebles-espejos": many(T.espejo, [[80, 175], [187, 175], [294, 175], [401, 175], [133, 345], [240, 345], [347, 345]], 0.75, "#d5ecef"),
};

// Used by the scenes of later lessons.
export { T, BACK, at };
