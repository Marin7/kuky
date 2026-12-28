// A1 · Unit 1 · Lesson 22 (la ropa), no words: ropa-<x> = one garment (x = the keys of T);
// lleva-<x> = Paula or Martin, full body, dressed with it (add more with figure()); chica-bufanda;
// tiempo-frio / tiempo-calor = both of them in the snow / on the beach; maleta-ropa = open suitcase; tienda-precios (price tags), tienda-ropa (shop).
import { paula, martin, person, chica, sunRays, sans } from "../kit.mjs";

const SKIN = "#efbb97", M_SKIN = "#e9b48f";
const R = (x, y, w, h, f, r = 0, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${more}/>`;
const P = (d, f, more = "") => `<path d="${d}" fill="${f}" ${more}/>`;
const L = (d, c, w, more = "") => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const dots = (list, r, c) => list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join("");
const pair = (one, dx = 62) => `<g transform="translate(${-dx} -22)">${one}</g><g transform="translate(${dx - 14} 34)">${one}</g>`;
const LONG = "M-34 -112 L-74 -96 L-128 58 L-88 72 L-64 0 V112 H64 V0 L88 72 L128 58 L74 -96 L34 -112";

// Garments, centred on 0,0, about 240 x 240.
export const T = {
  camiseta: `${P("M-36 -106 L-76 -92 L-132 -30 L-96 4 L-66 -24 V108 H66 V-24 L96 4 L132 -30 L76 -92 L36 -106 Q0 -66 -36 -106 Z", "#f2b632")}${L("M-36 -106 Q0 -66 36 -106", "#c98d14", 9)}${L("M-66 -24 V-44 M66 -24 V-44", "#c98d14", 4)}`,
  camisa: `${P(`${LONG} L0 -84 Z`, "#8fb4e3")}${L("M0 -80 V112", "#5f8cc4", 4)}${P("M-34 -112 L-46 -92 L-20 -58 L0 -84 Z M34 -112 L46 -92 L20 -58 L0 -84 Z", "#c5d9f3", 'stroke="#5f8cc4" stroke-width="4" stroke-linejoin="round"')}${dots([[10, -38], [10, 0], [10, 38], [10, 76]], 5, "#fff")}${R(24, -40, 30, 34, "#a9c6ec", 3, 'stroke="#5f8cc4" stroke-width="3"')}${L("M-122 42 L-82 56 M122 42 L82 56", "#5f8cc4", 4)}${L("M-64 0 V-30 M64 0 V-30", "#5f8cc4", 4)}`,
  jersey: `${P(`${LONG} Q0 -80 -34 -112 Z`, "#3f8f6b")}${L("M-34 -112 Q0 -78 34 -112", "#2b6b4e", 15)}${R(-64, 96, 128, 20, "#2b6b4e", 4)}${L("M-120 50 L-86 62 M120 50 L86 62", "#2b6b4e", 17, 'style="stroke-linecap:butt"')}${[-34, 6].map((y) => L(`M-60 ${y} l15 -16 l15 16 l15 -16 l15 16 l15 -16 l15 16 l15 -16 l15 16`, "#fff", 7)).join("")}${L("M-60 46 H60", "#f2d9a8", 9)}`,
  chaqueta: `${P("M-34 -108 L-78 -92 L-126 52 L-88 66 L-66 6 V92 H66 V6 L88 66 L126 52 L78 -92 L34 -108 Z", "#d8574a")}${P("M-30 -106 L-10 92 H10 L30 -106 Q0 -90 -30 -106 Z", "#7e2b24")}${P("M-34 -108 L-54 -84 L-22 -40 L-14 -106 Z M34 -108 L54 -84 L22 -40 L14 -106 Z", "#b8402f")}${L("M-22 -40 L-10 92 M22 -40 L10 92", "#f3e3c8", 5, 'stroke-dasharray="5 6"')}${L("M-54 36 l22 14 M54 36 l-22 14", "#8f2c20", 6)}${R(-68, 82, 56, 16, "#a83a30", 4)}${R(12, 82, 56, 16, "#a83a30", 4)}${L("M-122 44 L-86 58 M122 44 L86 58", "#a83a30", 9)}`,
  abrigo: `${P("M-34 -132 L-74 -116 L-112 44 L-76 54 L-60 -8 L-80 136 H80 L60 -8 L76 54 L112 44 L74 -116 L34 -132 Z", "#a9713f")}${P("M-34 -132 L-56 -104 L-34 -84 L-44 -70 L0 -14 L0 -84 Z M34 -132 L56 -104 L34 -84 L44 -70 L0 -14 L0 -84 Z", "#8a5829", 'stroke="#6b421c" stroke-width="3" stroke-linejoin="round"')}${L("M0 -14 V136", "#6b421c", 4)}${dots([[-18, 14], [18, 14], [-18, 48], [18, 48], [-18, 82], [18, 82]], 7, "#4f2f12")}${L("M-62 62 h30 M62 62 h-30", "#6b421c", 7)}${L("M-60 -8 L-56 -40 M60 -8 L56 -40", "#6b421c", 4)}`,
  pantalones: `${P("M-58 -124 H58 L76 128 H14 L0 -40 L-14 128 H-76 Z", "#3d5f94")}${R(-60, -128, 120, 20, "#2e4a77", 4)}${L("M0 -108 V-44", "#2a436c", 4)}${L("M-52 -100 Q-46 -76 -62 -68 M52 -100 Q46 -76 62 -68", "#2a436c", 4)}${L("M-72 112 H-16 M72 112 H16", "#7e9cc9", 4, 'stroke-dasharray="7 6"')}<circle cx="0" cy="-118" r="6" fill="#e8c46a"/>`,
  falda: `${P("M-50 -88 H50 L106 90 Q54 108 0 100 Q-54 108 -106 90 Z", "#c94f86")}${R(-54, -96, 108, 24, "#9c3464", 5)}${L("M-28 -66 L-56 92 M0 -66 V94 M28 -66 L56 92", "#9c3464", 4)}`,
  vestido: `${P("M-46 -130 L-30 -130 Q0 -84 30 -130 L46 -130 L54 -78 L38 -24 L98 122 Q48 138 0 130 Q-48 138 -98 122 L-38 -24 L-54 -78 Z", "#d8402b")}${R(-41, -34, 82, 17, "#7e2018", 4)}${dots([[-20, 16], [22, 6], [4, 44], [-44, 66], [44, 58], [-14, 88], [26, 100], [-62, 106], [70, 104], [-16, -62], [20, -64]], 7, "#fff")}`,
  bufanda: `${P("M22 -18 L64 -28 L88 116 H34 Z", "#c8372b")}${P("M-22 -14 L20 -30 L10 88 H-46 Z", "#e2483a")}<path d="M-92 -62 Q-98 -104 0 -108 Q98 -104 92 -62 Q92 -6 0 0 Q-92 -6 -92 -62 Z M-58 -72 Q0 -46 58 -72 Q42 -88 0 -88 Q-42 -88 -58 -72 Z" fill="#e2483a" fill-rule="evenodd"/>${L("M-84 -34 Q0 2 84 -34", "#fff", 9)}${L("M-32 26 L12 28 M-38 58 L8 60 M46 40 L74 36 M48 74 L80 70", "#fff", 9)}${L("M-40 92 v18 M-22 92 v18 M-6 92 v18 M42 120 v14 M60 120 v14 M78 120 v14", "#e2483a", 7)}`,
  zapatos: pair(`${P("M-70 24 V-34 Q-44 -46 -18 -32 Q6 -4 46 2 Q76 8 74 30 Z", "#7a4524")}${P("M-70 -34 Q-44 -46 -18 -32 Q-40 -22 -70 -28 Z", "#4a2610")}${P("M-72 24 H76 V38 H-26 V46 H-72 Z", "#33200f")}${L("M-10 -20 L10 -32 M4 -8 L22 -20", "#f3e3c8", 5)}`),
  zapatillas: pair(`${P("M-70 22 V-34 Q-60 -44 -50 -30 Q-34 -22 -18 -36 Q6 -4 46 0 Q80 6 76 24 Z", "#f7f7f5", 'stroke="#9fb0bf" stroke-width="3"')}${P("M44 0 Q80 6 76 24 H44 Q36 10 44 0 Z", "#2f86c9")}${L("M-44 14 Q-18 16 -8 -10 M-28 14 Q-4 16 6 0", "#e2483a", 8)}${R(-76, 22, 158, 20, "#2f86c9", 10)}${R(-76, 22, 158, 8, "#fff", 4)}${L("M-14 -30 L-2 -42 M0 -18 L12 -30 M14 -8 L26 -20", "#2f86c9", 5)}`),
  calcetines: [[-56, 0], [50, 14]].map(([x, y]) => `<g transform="translate(${x} ${y})">${P("M-34 -118 H22 V30 L66 68 Q84 92 58 108 Q42 116 26 106 L-22 74 Q-34 64 -34 46 Z", "#7d5bb0")}${R(-37, -122, 62, 24, "#f2b632", 5)}${L("M-32 -72 H20 M-32 -44 H20 M-32 -16 H20", "#f2b632", 10)}${P("M66 68 Q84 92 58 108 Q42 116 30 108 Q36 82 60 63 Z", "#f2b632")}</g>`).join(""),
  gorra: `${P("M-86 34 Q-92 -66 0 -70 Q88 -66 84 30 Z", "#2f86c9")}${P("M-10 34 Q70 6 128 40 Q136 58 112 58 Q50 44 -10 50 Z", "#1f659c")}${L("M0 -70 Q-34 -30 -34 32 M0 -70 Q40 -30 42 20", "#1f659c", 4)}<circle cx="0" cy="-72" r="8" fill="#1f659c"/><circle cx="4" cy="-12" r="19" fill="#f2b632"/>`,
  "gafas-de-sol": `${L("M-114 -22 L-126 -56 M114 -22 L126 -56", "#d8402b", 11)}${P("M-116 -34 H-14 Q-10 46 -62 46 Q-114 44 -116 -34 Z M116 -34 H14 Q10 46 62 46 Q114 44 116 -34 Z", "#2a2f3a", 'stroke="#d8402b" stroke-width="10" stroke-linejoin="round"')}${L("M-16 -24 Q0 -36 16 -24", "#d8402b", 10)}${L("M-96 -8 L-78 -22 M-90 14 L-56 -18 M34 -8 L52 -22 M40 14 L74 -18", "#8fa3bd", 6)}`,
  "bañador": `${P("M-54 -124 H-36 Q-34 -66 0 -62 Q34 -66 36 -124 H54 Q50 -74 62 -52 Q38 -4 66 46 Q30 62 16 112 H-16 Q-30 62 -66 46 Q-38 -4 -62 -52 Q-50 -74 -54 -124 Z", "#159a9c")}${[-20, 10, 40].map((y) => L(`M-46 ${y} q8 -12 16 0 t16 0 t16 0 t16 0 t16 0`, "#fff", 6)).join("")}`,
};
const g = (n, x, y, s = 1, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${T[n]}</g>`;
const tile = (n, bg, s = 1.18) => `${R(0, 0, 480, 360, bg)}<circle cx="240" cy="180" r="166" fill="#fff" opacity=".55"/>${g(n, 240, 180, s)}`;

// A whole person in Paula's units (head centre 0,0; feet at 440). top: [kind, colour, dark]; bottom: [kind, colour].
const TORSO = "M-100 214 C-98 130 -74 98 -32 88 L-24 84 Q0 116 24 84 L32 88 C74 98 98 130 100 214 Z";
export function figure(who, x, hy, s, { top, bottom = ["pantalones", "#3d5f94"], shoes = "zapatos", scarf, cap, shades }) {
  const m = who === martin, skin = m ? M_SKIN : SKIN, [kind, c, d] = top;
  const short = kind === "camiseta" || kind === "vestido", feet = shoes === "zapatos" ? ["#7a4524", "#33200f"] : ["#f7f7f5", "#2f86c9"];
  const legs = bottom[0] === "pantalones" && kind !== "vestido" ? P("M-82 200 H82 L74 420 H12 L0 260 L-12 420 H-74 Z", bottom[1]) : R(-54, 250, 38, 172, skin, 10) + R(16, 250, 38, 172, skin, 10);
  const foot = (k) => `<g transform="scale(${k} 1)">${P("M10 440 V414 Q34 402 58 414 Q88 420 88 440 Z", feet[0], 'stroke="#8794a0" stroke-width="1.5"')}${R(8, 432, 82, 13, feet[1], 5)}</g>`;
  const skirt = kind === "vestido" ? P("M-88 190 H88 L122 338 Q0 356 -122 338 Z", c) : bottom[0] === "falda" ? P("M-84 200 H84 L112 326 Q0 342 -112 326 Z", bottom[1]) + L("M-40 218 L-52 326 M0 218 V330 M40 218 L52 326", "#9c3464", 4) : "";
  const arms = [-1, 1].map((k) => `<g transform="scale(${k} 1)">${L("M82 134 Q108 180 104 226", short ? skin : d, 28)}${short ? L("M80 130 Q92 148 98 164", d, 34) : ""}<circle cx="104" cy="242" r="15" fill="${skin}"/></g>`).join("");
  const front = {
    camiseta: L("M-24 84 Q0 116 24 84", d, 7),
    camisa: P("M-24 80 L-38 94 L-14 122 L0 102 Z M24 80 L38 94 L14 122 L0 102 Z", "#fff", `stroke="${d}" stroke-width="3" stroke-linejoin="round"`) + L("M0 104 V212", d, 3) + dots([[8, 134], [8, 162], [8, 190]], 4, "#fff"),
    jersey: L("M-26 84 Q0 118 26 84", d, 13) + L("M-84 152 l14 -14 l14 14 l14 -14 l14 14 l14 -14 l14 14 l14 -14 l14 14 l14 -14 l14 14 l14 -14 l14 14", "#fff", 6) + R(-100, 200, 200, 16, d, 5),
    chaqueta: P("M-24 84 Q0 116 24 84 L16 214 H-16 Z", "#f7f3ea") + P("M-26 82 L-46 100 L-22 146 L-14 104 Z M26 82 L46 100 L22 146 L14 104 Z", d) + L("M-22 146 L-16 212 M22 146 L16 212", d, 5) + L("M-68 176 l22 10 M68 176 l-22 10", d, 6),
    abrigo: P("M-98 196 H98 L112 350 H-112 Z", c) + P("M-26 82 L-46 100 L-30 116 L-38 128 L0 172 L0 112 Z M26 82 L46 100 L30 116 L38 128 L0 172 L0 112 Z", d) + L("M0 172 V350", d, 4) + dots([[-18, 200], [18, 200], [-18, 236], [18, 236], [-18, 272], [18, 272]], 6, "#4f2f12") + L("M-80 262 h30 M80 262 h-30", d, 6),
    vestido: L("M-24 84 Q0 116 24 84", d, 5) + R(-92, 186, 184, 16, d, 4) + dots([[-50, 130], [0, 140], [50, 130], [-26, 168], [28, 168], [-60, 236], [0, 226], [60, 236], [-84, 300], [-30, 280], [30, 280], [84, 300], [0, 322]], 6, "#fff"),
  }[kind];
  return `${who(x, hy, s)}<g transform="translate(${x} ${hy}) scale(${s})">${legs}${foot(-1)}${foot(1)}${P("M-34 90 Q-17 78 -17 58 H17 Q17 78 34 90 L0 122 Z", skin)}${P("M-17 58 H17 V66 Q0 78 -17 66 Z", "#000", 'opacity=".1"')}${skirt}${P(TORSO, c, m ? `stroke="${c}" stroke-width="19" stroke-linejoin="round"` : "")}${front}${arms}
    ${scarf ? `${P("M16 92 L48 88 L58 200 H22 Z", "#c8372b")}${P("M-56 78 Q0 104 56 78 Q66 104 50 114 Q0 136 -50 114 Q-66 104 -56 78 Z", "#e2483a")}${L("M22 146 L52 144 M24 172 L55 170", "#fff", 7)}` : ""}
    ${cap ? `${P("M-56 -34 Q-58 -98 0 -100 Q58 -98 56 -34 Q0 -50 -56 -34 Z", "#2f86c9")}${P("M-46 -40 Q0 -62 46 -40 Q58 -28 48 -24 Q0 -42 -48 -24 Q-58 -28 -46 -40 Z", "#1f659c")}<circle cx="0" cy="-72" r="11" fill="#f2b632"/>` : ""}
    ${shades ? P("M-40 -20 H-4 Q-4 8 -21 8 Q-39 8 -40 -20 Z M40 -20 H4 Q4 8 21 8 Q39 8 40 -20 Z", "#2a2f3a", 'stroke="#d8402b" stroke-width="4" stroke-linejoin="round"') + L("M-5 -16 H5", "#d8402b", 5) : ""}</g>`;
}
const CAMISA = ["camisa", "#8fb4e3", "#6f97cc"], JERSEY = ["jersey", "#3f8f6b", "#2b6b4e"], ABRIGO = ["abrigo", "#a9713f", "#855427"], CAMISETA = ["camiseta", "#f2b632", "#d99a1c"], CHAQUETA = ["chaqueta", "#d8574a", "#a83a30"], VESTIDO = ["vestido", "#d8402b", "#a82a1c"];
const FALDA = ["falda", "#c94f86"];
const room = (c) => `${R(0, 0, 480, 360, c)}${R(0, 306, 480, 54, "#d8b48c")}<ellipse cx="240" cy="340" rx="110" ry="12" opacity=".14"/>`;
const alone = (c, who, o) => `${room(c)}${figure(who, 240, 68, 0.62, o)}`;
const flakes = [[40, 40], [30, 105], [56, 150], [222, 28], [248, 130], [262, 30], [420, 60], [448, 160], [212, 90], [24, 250], [236, 230], [452, 250]].map(([x, y]) => `<g transform="translate(${x} ${y})">${L("M-9 0 H9 M-5 -8 L5 8 M5 -8 L-5 8", "#fff", 3.5)}</g>`).join("");
const tag = (x, y, t) => `<g transform="translate(${x} ${y})">${P("M-46 0 L-30 -20 H46 V20 H-30 Z", "#fff", 'stroke="#c9b48e" stroke-width="3" stroke-linejoin="round"')}<circle cx="-30" cy="0" r="4.5" fill="#c9b48e"/><text x="9" y="9" text-anchor="middle" ${sans} font-weight="700" font-size="25" fill="#b5381f">${t}</text></g>`;

export default {
  ...Object.fromEntries(Object.entries({
    camiseta: ["#dcecf7"], camisa: ["#fbe9cf"], jersey: ["#f9e2dc"], pantalones: ["#f7ecc9"], falda: ["#dff0e4"], vestido: ["#d9ecf5"], abrigo: ["#dbe8f3"], chaqueta: ["#e3efdc"],
    bufanda: ["#dbe8f3"], zapatos: ["#f3e6c9", 1.3], zapatillas: ["#fbe0c9", 1.3], calcetines: ["#e0f0ea"], gorra: ["#fdebc4", 1.3], "gafas-de-sol": ["#fdebc4", 1.25], "bañador": ["#fdebc4"],
  }).map(([n, [bg, s]]) => [`ropa-${n.replace("ñ", "n")}`, tile(n, bg, s)])),
  "lleva-camisa-falda": alone("#fbe9cf", paula, { top: CAMISA, bottom: FALDA }),
  "lleva-jersey-pantalones": alone("#f9e2dc", martin, { top: JERSEY, shoes: "zapatillas" }),
  "lleva-vestido": alone("#d9ecf5", paula, { top: VESTIDO }),
  "lleva-chaqueta-pantalones": alone("#e3efdc", paula, { top: CHAQUETA, shoes: "zapatillas" }),
  "lleva-abrigo-bufanda": alone("#c9dcec", martin, { top: ABRIGO, scarf: true }),
  "lleva-camiseta-gorra": alone("#d5ecf2", martin, { top: CAMISETA, cap: true, shoes: "zapatillas" }),
  "chica-bufanda": `${room("#e8e0f2")}${chica(240, 340, 0.8)}<g transform="translate(240 214)">${P("M14 20 L52 14 L64 96 H26 Z", "#c8372b")}${P("M-74 -8 Q0 26 74 -8 Q86 18 68 28 Q0 54 -68 28 Q-86 18 -74 -8 Z", "#e2483a")}${L("M22 50 L56 46 M25 76 L60 72", "#fff", 8)}</g>`,
  "tiempo-frio": `${R(0, 0, 480, 360, "#a9c8e0")}${P("M-20 270 L90 110 L190 230 L290 90 L420 240 L500 170 V360 H-20 Z", "#8aaecb")}${P("M90 110 L58 157 L84 150 L98 166 L124 151 Z M290 90 L252 146 L280 138 L300 154 L334 141 Z", "#fff")}${P("M0 274 Q120 250 240 272 T480 262 V360 H0 Z", "#f4f9fd")}${figure(paula, 140, 70, 0.62, { top: ["abrigo", "#b04a6a", "#85304d"], scarf: true })}${figure(martin, 340, 66, 0.62, { top: ABRIGO, scarf: true })}${flakes}`,
  "tiempo-calor": `${R(0, 0, 480, 360, "#aee0f5")}${sunRays(240, 58, 42, 60, 14, "#f7c64a", 6)}<circle cx="240" cy="58" r="34" fill="#f9b934"/>${R(0, 170, 480, 80, "#3fa9d0")}${L("M20 196 q12 -9 24 0 t24 0 M210 210 q12 -9 24 0 t24 0 M400 194 q12 -9 24 0 t24 0", "#fff", 4)}${P("M0 246 Q120 232 240 246 T480 242 V360 H0 Z", "#f3d9a0")}${figure(paula, 130, 70, 0.62, { top: VESTIDO, shades: true })}${figure(martin, 350, 72, 0.62, { top: CAMISETA, cap: true, shoes: "zapatillas", shades: true })}`,
  "maleta-ropa": `${R(0, 0, 480, 360, "#dff0ee")}${R(16, 24, 448, 312, "#a83024", 24)}${R(32, 40, 200, 280, "#f6e3cf", 12)}${R(248, 40, 200, 280, "#f6e3cf", 12)}${R(232, 30, 16, 300, "#7e2018")}${g("camiseta", 84, 92, 0.36)}${g("camiseta", 180, 92, 0.36)}${g("camiseta", 84, 180, 0.36)}${g("bañador", 180, 184, 0.36)}${g("zapatillas", 132, 272, 0.52)}${g("vestido", 302, 118, 0.52)}${g("gorra", 398, 90, 0.36)}${g("gafas-de-sol", 398, 164, 0.32)}${g("falda", 302, 254, 0.42)}${g("calcetines", 396, 256, 0.42)}`,
  "tienda-precios": `${R(0, 0, 480, 360, "#fbeedb")}${R(0, 166, 480, 14, "#b77d4f")}${R(0, 344, 480, 16, "#b77d4f")}${g("falda", 82, 74, 0.6)}${tag(84, 146, "30 €")}${g("chaqueta", 240, 72, 0.58)}${tag(242, 146, "60 €")}${g("camisa", 398, 74, 0.58)}${tag(400, 146, "25 €")}${g("zapatos", 98, 244, 0.56)}${tag(84, 320, "45 €")}${g("calcetines", 240, 242, 0.5)}${tag(242, 322, "5 €")}${g("pantalones", 398, 240, 0.48)}${tag(400, 322, "35 €")}`,
  "tienda-ropa": `${R(0, 0, 480, 360, "#fbeedb")}${L("M20 40 H460", "#8a8f98", 8)}${[["vestido", 60], ["camiseta", 160], ["abrigo", 320], ["falda", 420]].map(([n, x]) => L(`M${x} 40 V62`, "#8a8f98", 5) + g(n, x, 114, 0.4)).join("")}${paula(120, 158, 0.72)}${person(360, 158, 0.72, { hair: "#7a3f22", style: "bun", shirt: "#6b5aa8" })}${R(0, 284, 480, 76, "#b77d4f")}${R(0, 276, 480, 16, "#d9a46e", 4)}${g("chaqueta", 240, 232, 0.52)}`,
};
