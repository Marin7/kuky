// A1 · Unit 5, lessons 4-8. No words in the picture unless noted.
// compra-<x> (online / shop), mano-<x> (second hand), dialogo-<x> (phrase in the bubble; -q = gap), muertos-<x> (Día de los Muertos),
// marca-<x> (Spanish brands, no logos; marca-mapa has city names, marca-mapa-numeros has numbers).
import { paula, martin, person, chica, bubble, sunRays, sans } from "../kit.mjs";
import { T } from "./a1-u01-l22.mjs";

const R = (x, y, w, h, f, r = 0, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${more}/>`;
const P = (d, f, more = "") => `<path d="${d}" fill="${f}" ${more}/>`;
const L = (d, c, w, more = "") => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const C = (x, y, r, f, more = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${more}/>`;
const X = (x, y, t, size = 24, fill = "#b5381f", anchor = "middle") => `<text x="${x}" y="${y}" text-anchor="${anchor}" ${sans} font-weight="700" font-size="${size}" fill="${fill}">${t}</text>`;
const at = (x, y, s, inner, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${inner}</g>`;
const g = (n, x, y, s, a = 0) => at(x, y, s, T[n], a);
const tile = (bg, inner) => `${R(0, 0, 480, 360, bg)}<circle cx="240" cy="180" r="166" fill="#fff" opacity=".55"/>${inner}`;
const tag = (x, y, t) => at(x, y, 1, `${P("M-46 0 L-30 -20 H46 V20 H-30 Z", "#fff", 'stroke="#c9b48e" stroke-width="3" stroke-linejoin="round"')}${C(-30, 0, 4.5, "#c9b48e")}${X(9, 9, t, 24)}`);

// ---- things, centred on 0,0 ----
const cart = `${L("M-130 -90 H-96 L-62 50 H84", "#4a5568", 12)}${P("M-88 -62 H112 L88 22 H-68 Z", "#dfe7ef", 'stroke="#4a5568" stroke-width="8" stroke-linejoin="round"')}${L("M-44 -60 L-34 20 M0 -60 V20 M46 -60 L38 20 M-80 -22 H100", "#4a5568", 4)}${C(-46, 84, 18, "#d8402b")}${C(70, 84, 18, "#d8402b")}`;
const parcel = `${R(-100, -70, 200, 150, "#c99a63", 6)}${R(-100, -70, 200, 34, "#b98650", 6)}${R(-18, -70, 36, 150, "#e8cfa4")}${R(38, 26, 48, 38, "#fff", 3)}${L("M46 38 h32 M46 50 h22", "#8a8f98", 4)}`;
const bankCard = `${R(-125, -78, 250, 156, "#2f6fb0", 16)}${R(-125, -48, 250, 30, "#1c3f66")}${R(-100, 2, 44, 32, "#e8c46a", 5)}${L("M-100 54 h36 M-50 54 h36 M0 54 h36", "#fff", 7)}${C(80, 38, 18, "#e2483a")}${C(100, 38, 18, "#f2b632", 'opacity=".85"')}`;
const note = (n, f) => `${R(-100, -48, 200, 96, f, 6, 'stroke="#fff" stroke-width="4"')}${C(0, 0, 30, "#fff", 'opacity=".45"')}${X(-68, -14, n, 28, "#fff")}${X(68, 36, n, 28, "#fff")}`;
const coin = (x, y, t) => `${C(x, y, 32, "#c9952a")}${C(x, y, 25, "#f0cc62")}${X(x, y + 10, t, 28, "#8a5f10")}`;
const bag = (c = "#d8402b") => `${L("M-34 -60 Q-34 -112 0 -112 Q34 -112 34 -60", "#6b421c", 8)}${P("M-78 -62 H78 L90 100 H-90 Z", c)}${P("M-78 -62 H78 L80 -36 H-80 Z", "#000", 'opacity=".12"')}`;
const laptop = (inner) => `${R(-150, -110, 300, 190, "#3a3f4a", 12)}${R(-138, -98, 276, 166, "#fff", 4)}${inner}${P("M-180 80 H180 L196 102 H-196 Z", "#8a93a0")}`;
const phone = `${R(-66, -130, 132, 260, "#2a2f3a", 20)}${R(-56, -108, 112, 210, "#fff", 4)}${C(0, 116, 7, "#8a93a0")}${at(0, -46, 0.34, T.vestido)}${R(-42, 24, 84, 26, "#f2b632", 13)}${at(0, 76, 0.16, cart)}`;
const van = `${P("M-150 -70 H40 V60 H-150 Z", "#f2b632")}${P("M40 -36 H96 L138 14 V60 H40 Z", "#e09a1c")}${P("M56 -22 H90 L116 12 H56 Z", "#cfe8f5")}${at(-56, -8, 0.42, parcel)}${C(-92, 62, 27, "#2a2f3a")}${C(-92, 62, 11, "#cfd6de")}${C(88, 62, 27, "#2a2f3a")}${C(88, 62, 11, "#cfd6de")}${L("M-172 -40 h-34 M-172 -10 h-24 M-172 20 h-34", "#8a93a0", 7)}`;
const bike = (c, old) => `${[-86, 86].map((x) => `${C(x, 44, 56, "none", `stroke="${old ? "#6b5a4a" : "#2a2f3a"}" stroke-width="10"`)}${L(`M${x - 50} 44 h100 M${x} -6 v100 M${x - 36} 8 l72 72 M${x + 36} 8 l-72 72`, "#b9c0c8", 2)}`).join("")}${L("M-86 44 L-40 -40 H54 L0 44 Z M-86 44 H0 L-46 -56 M86 44 L48 -72 H80", c, 11)}${L("M-70 -60 H-26", "#3a2820", 14)}${C(0, 44, 13, "#4a5568")}${old ? `${L("M-20 -40 h18 M22 6 l10 -16", "#8a5829", 11)}${at(60, 74, 1, `${R(-14, -8, 28, 16, "#f3d9b0", 4)}`, 30)}` : ""}`;
const shine = (pts) => pts.map(([x, y, k]) => at(x, y, k, P("M0 -20 L5 -5 L20 0 L5 5 L0 20 L-5 5 L-20 0 L-5 -5 Z", "#f7c64a"))).join("");
const hole = `${P("M-30 6 L-10 -14 L6 0 L26 -16 L34 14 L14 40 L-6 28 L-26 38 Z", "#fff8e6", 'stroke="#c98d14" stroke-width="4" stroke-linejoin="round"')}`;
const recycle = [0, 120, 240].map((a) => at(0, 0, 1, `${P("M-46 -96 H26 L56 -44 L20 -44 L4 -70 H-32 Z", "#3f9b5a")}${P("M74 -76 L62 -6 L0 -32 Z", "#3f9b5a")}`, a)).join("");
const bin = `${R(-74, -84, 148, 22, "#5b6572", 8)}${R(-24, -104, 48, 22, "#5b6572", 8)}${P("M-64 -56 H64 L50 110 H-50 Z", "#7b8794")}${L("M-28 -34 L-22 90 M0 -34 V90 M28 -34 L22 90", "#5b6572", 8)}`;
const hand = (x, y, sleeve, flip = 1) => `<g transform="translate(${x} ${y}) scale(${flip} 1)">${L("M-110 26 L-44 8", sleeve, 48)}${L("M-40 6 L10 -4", "#efbb97", 36)}${L("M2 -14 L40 -20 M8 -2 L48 -4 M4 12 L42 14", "#efbb97", 13)}</g>`;

const skull = (deco = true) => `${P("M-84 -10 C-88 -80 -46 -112 0 -112 C46 -112 88 -80 84 -10 C82 22 62 36 54 48 V88 Q54 102 38 102 H-38 Q-54 102 -54 88 V48 C-62 36 -82 22 -84 -10 Z", "#fffaf0", 'stroke="#d9cbb2" stroke-width="4"')}
  ${deco ? [-36, 36].map((x) => Array.from({ length: 8 }, (_, i) => C(x + Math.cos(i * 0.785) * 24, -8 + Math.sin(i * 0.785) * 24, 9, x < 0 ? "#e2578f" : "#2f9cc9")).join("")).join("") : ""}
  ${C(-36, -8, 21, "#2a2230")}${C(36, -8, 21, "#2a2230")}${P("M0 20 L-12 42 Q0 36 12 42 Z", "#2a2230")}${L("M-38 66 H38 M-26 56 V78 M-9 56 V78 M9 56 V78 M26 56 V78", "#2a2230", 4)}
  ${deco ? `${Array.from({ length: 6 }, (_, i) => C(Math.cos(i * 1.047) * 13, -72 + Math.sin(i * 1.047) * 13, 9, "#f28c28")).join("")}${C(0, -72, 8, "#f7d14a")}${L("M-58 -56 q14 -16 26 -4 M58 -56 q-14 -16 -26 -4", "#3f9b5a", 5)}${C(-62, 30, 6, "#e2578f")}${C(62, 30, 6, "#2f9cc9")}` : ""}`;
const marigold = (r = 60) => [1, 0.76, 0.52, 0.28].map((k, j) => Array.from({ length: 14 }, (_, i) => { const a = (i + j / 2) * 0.4488; return C(Math.cos(a) * r * k * 0.8, Math.sin(a) * r * k * 0.8, r * 0.24, ["#e8791a", "#f28c28", "#f7a234", "#fbbd4a"][j]); }).join("")).join("");
const candle = `${P("M0 -112 Q26 -74 0 -58 Q-26 -74 0 -112 Z", "#f7a234")}${P("M0 -94 Q12 -72 0 -62 Q-12 -72 0 -94 Z", "#fff1a8")}${L("M0 -62 V-46", "#3a2820", 4)}${R(-30, -46, 60, 140, "#fff6e2", 8)}${P("M-30 -40 Q-22 -14 -14 -34 Q-4 0 6 -36 Q18 -10 30 -38 V-46 H-30 Z", "#f0dfba")}${R(-58, 92, 116, 18, "#c0533b", 8)}`;
const bread = `<ellipse cx="0" cy="44" rx="126" ry="30" fill="#e3e9ee"/>${P("M-104 40 C-112 -36 -56 -70 0 -70 C56 -70 112 -36 104 40 Q0 62 -104 40 Z", "#c9803a")}${L("M-78 14 Q-40 -30 0 -48 Q40 -30 78 14 M-30 40 Q-14 -10 0 -48 Q14 -10 30 40", "#e5a85c", 20)}${C(0, -60, 24, "#e5a85c")}${[[-70, -20], [-48, -42], [-20, -20], [22, -22], [52, -40], [74, -14], [-54, 16], [52, 18], [0, 10], [-90, 16], [90, 20]].map(([x, y]) => C(x, y, 3.5, "#fff")).join("")}`;
const flag = (x, y, c, s = 1) => at(x, y, s, `${P("M-38 0 H38 V66 L25 78 L12 66 L0 78 L-12 66 L-25 78 L-38 66 Z", c)}${C(-14, 26, 7, "#fff")}${C(14, 26, 7, "#fff")}${P("M-16 46 Q0 60 16 46 Q0 50 -16 46 Z", "#fff")}${C(-26, 10, 4, "#fff")}${C(26, 10, 4, "#fff")}`);
const FC = ["#e2578f", "#2f9cc9", "#f28c28", "#7d5bb0", "#3f9b5a"];
const paper = (y, n = 5, s = 1) => `${L(`M0 ${y} Q240 ${y + 14} 480 ${y}`, "#7a4524", 3)}${Array.from({ length: n }, (_, i) => flag((480 / n) * (i + 0.5), y + 8, FC[i % 5], s)).join("")}`;
const frame = (x, y, s, inner) => at(x, y, s, `${R(-66, -80, 132, 160, "#8a5829", 6)}${R(-52, -66, 104, 132, "#e9dcc0")}<svg x="-52" y="-66" width="104" height="132" viewBox="-52 -66 104 132">${inner}</svg>`);
const gran = person(0, -6, 0.62, { hair: "#c9c4bd", style: "bun", shirt: "#7d5bb0", old: true, glasses: true });
const grandpa = person(0, -6, 0.62, { hair: "#c9c4bd", style: "bald", shirt: "#3f6b57", old: true, moustache: true });

const lolly = `${R(-6, 30, 12, 120, "#fff", 5, 'stroke="#c3ccd4" stroke-width="2"')}${C(0, -26, 70, "#e2483a")}${P("M0 -26 m-54 -30 q40 -40 84 -10 q-50 -4 -84 10 Z", "#fff", 'opacity=".45"')}${L("M-64 -8 Q0 34 64 -8", "#f7c64a", 14)}`;
const car = `${P("M-150 34 Q-152 -8 -104 -14 L-66 -62 Q-60 -70 -46 -70 H42 Q54 -70 62 -60 L98 -16 Q148 -8 150 34 Q150 48 136 48 H-138 Q-150 48 -150 34 Z", "#d8402b")}${P("M-84 -16 L-52 -54 H-8 V-16 Z M6 -54 H42 L74 -16 H6 Z", "#cfe8f5")}${C(-88, 48, 30, "#2a2f3a")}${C(-88, 48, 13, "#cfd6de")}${C(86, 48, 30, "#2a2f3a")}${C(86, 48, 13, "#cfd6de")}${R(130, 8, 18, 14, "#fbe28a", 4)}${L("M-20 4 h18", "#8f2c20", 6)}`;
const purse = `${L("M-62 -34 Q-60 -116 0 -116 Q60 -116 62 -34", "#7a4524", 13)}${P("M-104 -40 H104 L118 90 Q118 100 106 100 H-106 Q-118 100 -118 90 Z", "#b5753c")}${P("M-104 -40 H104 L108 14 Q0 54 -108 14 Z", "#9a5e2b")}${R(-16, 14, 32, 32, "#e8c46a", 6)}${L("M-100 84 H100", "#e5b07a", 3, 'stroke-dasharray="8 7"')}`;
const shelf = (y, items) => `${R(24, y, 432, 10, "#b77d4f")}${items}`;
const fruit = (x, y, c, n = 5) => Array.from({ length: n }, (_, i) => C(x + i * 22, y - 12, 13, c)).join("") + Array.from({ length: n - 1 }, (_, i) => C(x + 11 + i * 22, y - 30, 13, c)).join("");

const shop = `${R(0, 0, 480, 360, "#fbeedb")}${L("M20 34 H460", "#8a8f98", 8)}${[["vestido", 50], ["camiseta", 150], ["abrigo", 330], ["falda", 430]].map(([n, x]) => L(`M${x} 34 V56`, "#8a8f98", 5) + g(n, x, 104, 0.36)).join("")}`;
const counter = `${R(0, 300, 480, 60, "#b77d4f")}${R(0, 292, 480, 14, "#d9a46e", 4)}`;
const clerk = (x, y = 176, s = 0.72) => person(x, y, s, { hair: "#7a3f22", style: "bun", shirt: "#6b5aa8" });
// Paula (or Martin) and the shop assistant; `who` speaks.
const talk = (who, text, { client = paula, item = "chaqueta", size = 25, w = 270, extra = "" } = {}) => `${R(0, 0, 480, 360, "#fbeedb")}${client(110, 188, 0.68)}${clerk(370, 188, 0.68)}${counter}${item ? g(item, 240, 252, 0.44) : ""}${extra}${who === "clerk" ? bubble(470 - w, 22, w, text, size, "right", { x: 372, y: 116 }) : bubble(10, 22, w, text, size, "left", { x: 112, y: 116 })}`;

// Spain, projected from longitude / latitude.
const xy = ([lon, lat]) => `${(30 + (lon + 9.5) * 29).toFixed(0)} ${(24 + (43.9 - lat) * 38).toFixed(0)}`;
const land = (pts, f) => P(`M${pts.map(xy).join(" L")} Z`, f, 'stroke="#fff" stroke-width="4" stroke-linejoin="round"');
const BORDER = [[-7.4, 37.2], [-7.4, 38.2], [-7, 38.9], [-7.3, 39.6], [-6.9, 40.2], [-6.9, 41], [-6.3, 41.6], [-8.2, 42], [-8.9, 41.9]];
const SPAIN = [[-8.8, 42.5], [-9.3, 42.9], [-8.4, 43.4], [-7.7, 43.8], [-5.8, 43.6], [-3.8, 43.5], [-1.8, 43.4], [-0.7, 42.9], [0.7, 42.7], [1.7, 42.5], [3.2, 42.4], [3.2, 41.9], [2.2, 41.35], [0.9, 41], [0.5, 40.6], [-0.3, 39.5], [0.2, 38.75], [-0.5, 38.3], [-0.7, 37.6], [-1.6, 37.35], [-2.2, 36.75], [-4.4, 36.7], [-5.6, 36], [-6.4, 36.8], ...BORDER];
const PORTUGAL = [[-8.7, 41], [-9.4, 38.8], [-8.8, 37], ...BORDER];
const CITIES = [["A Coruña", -8.4, 43.2, 78, 5], ["Madrid", -3.7, 40.4, 0, -16], ["Barcelona", 2.1, 41.45, -66, -14], ["Valencia", -0.4, 39.5, -60, 8], ["Mallorca", 3, 39.6, 0, 40]];
const map = (label) => `${R(0, 0, 480, 360, "#a9d6ea")}${land(PORTUGAL, "#d9dccb")}${land(SPAIN, "#f6d58a")}<ellipse cx="392" cy="187" rx="19" ry="13" fill="#f6d58a" stroke="#fff" stroke-width="3"/><ellipse cx="346" cy="212" rx="8" ry="5" fill="#f6d58a"/><ellipse cx="424" cy="172" rx="9" ry="5" fill="#f6d58a"/>${CITIES.map(([n, lon, lat, dx, dy], i) => { const [x, y] = xy([lon, lat]).split(" ").map(Number); return label ? `${C(x, y, 8, "#d8402b", 'stroke="#fff" stroke-width="3"')}${X(x + dx, y + dy, n, 21, "#5a2a12")}` : `${C(x, y, 20, "#d8402b", 'stroke="#fff" stroke-width="4"')}${X(x, y + 9, i + 1, 25, "#fff")}`; }).join("")}`;

export default {
  // Lesson 4: comprar online / en la tienda
  "compra-online": `${R(0, 0, 480, 360, "#e6eef5")}${R(20, 30, 100, 120, "#2c3f63", 6)}${C(84, 66, 18, "#fdf1c7")}${paula(150, 150, 0.8)}${R(0, 296, 480, 64, "#c98f5e")}${at(330, 206, 0.78, laptop(`${g("vestido", -84, -14, 0.44)}${g("chaqueta", 6, -14, 0.44)}${g("zapatos", 92, -14, 0.36)}${R(-120, 46, 72, 14, "#f2b632", 7)}${R(-32, 46, 72, 14, "#f2b632", 7)}${R(56, 46, 72, 14, "#f2b632", 7)}`))}${chica(56, 298, 0.26)}`,
  "compra-tienda": `${shop}${martin(170, 186, 0.8)}${at(330, 264, 0.8, bag())}${R(0, 344, 480, 16, "#d8b48c")}`,
  "compra-carrito": tile("#e3efdc", `${g("camiseta", 232, 92, 0.42)}${g("bañador", 300, 92, 0.36)}${at(240, 196, 1.05, cart)}`),
  "compra-paquete": tile("#dbe8f3", at(240, 180, 1.2, parcel)),
  "compra-tarjeta": tile("#fdebc4", at(240, 180, 1.1, bankCard, -8)),
  "compra-efectivo": tile("#f9e2dc", `${at(224, 130, 1.1, note("50", "#e09a4a"), -10)}${at(256, 196, 1.1, note("20", "#4f8fc4"), 6)}${coin(150, 276, "1")}${coin(222, 292, "2")}${coin(296, 284, "1")}`),
  "compra-bolsa": tile("#dff0e4", `${g("bufanda", 232, 84, 0.5)}${at(240, 206, 1.15, bag())}`),
  "compra-probador": `${R(0, 0, 480, 360, "#f3e6d6")}${R(0, 318, 480, 42, "#c9a27a")}${R(86, 30, 308, 14, "#8a5a3c", 6)}${R(170, 60, 140, 250, "#cfe5ee", 6, 'stroke="#8a5a3c" stroke-width="8"')}${L("M196 240 L250 90 M232 260 L286 120", "#fff", 8)}${g("vestido", 240, 176, 0.62)}${P("M92 44 H172 Q150 180 178 316 H92 Z M388 44 H308 Q330 180 302 316 H388 Z", "#b5433a")}${L("M116 50 V312 M142 50 V312 M364 50 V312 M338 50 V312", "#8f2c26", 4)}`,
  "compra-cola": `${R(0, 0, 480, 360, "#fbeedb")}${clerk(430, 190, 0.5)}${R(366, 270, 114, 90, "#b77d4f")}${R(360, 260, 120, 14, "#d9a46e", 4)}${[[40, { hair: "#c9c4bd", style: "bald", shirt: "#c0533b", old: true }], [126, { hair: "#b5652a", style: "ponytail", shirt: "#3f8f6b" }], [212, { hair: "#2b1d17", style: "curly", shirt: "#f2b632" }]].map(([x, o]) => person(x, 180, 0.5, o) + R(x - 50, 284, 100, 76, "#3d5f94")).join("")}${martin(302, 178, 0.5, { mood: "tired" })}${R(252, 280, 100, 80, "#3d5f94")}`,
  "compra-movil": tile("#e8e0f2", at(240, 180, 1.2, phone)),
  "compra-envio": `${R(0, 0, 480, 360, "#cfe8f5")}${R(0, 268, 480, 92, "#8a93a0")}${L("M20 318 H90 M150 318 H220 M280 318 H350 M410 318 H470", "#fff", 7)}${at(240, 204, 1.15, van)}`,
  "compra-pedido": `${R(0, 0, 480, 360, "#e6eef5")}${R(20, 14, 440, 332, "#3a3f4a", 16)}${R(34, 28, 412, 304, "#fff", 6)}${at(76, 62, 0.22, cart)}${L("M50 96 H430 M50 176 H430 M50 252 H430", "#d5dce4", 3)}${g("vestido", 96, 136, 0.25)}${X(420, 146, "40 €", 32, "#3a3f4a", "end")}${g("gorra", 96, 218, 0.34)}${X(420, 226, "15 €", 32, "#3a3f4a", "end")}${at(96, 292, 0.3, van)}${X(420, 304, "5 €", 32, "#3a3f4a", "end")}`,
  // Lesson 5: segunda mano
  "mano-bici-nueva": tile("#dff0e4", `${at(240, 190, 1.05, bike("#d8402b"))}${shine([[90, 84, 1.1], [386, 78, 1.3], [250, 62, 0.8]])}${tag(240, 320, "200 €")}`),
  "mano-bici-usada": tile("#f3e6c9", `${at(240, 190, 1.05, bike("#b0705c", true))}${tag(240, 320, "50 €")}`),
  "mano-rota": tile("#dcecf7", `${g("camiseta", 240, 180, 1.18)}${at(240, 200, 1.1, hole)}`),
  "mano-reparar": tile("#dcecf7", `${g("camiseta", 240, 180, 1.18)}${at(240, 196, 1.1, R(-36, -30, 72, 64, "#2f86c9", 8, 'stroke="#fff" stroke-width="5" stroke-dasharray="9 7"'))}${L("M296 176 L372 108", "#8a93a0", 8)}${C(366, 113, 4, "#fff")}${L("M370 110 Q430 120 408 180 Q390 220 430 250", "#d8402b", 4)}`),
  "mano-vender": tile("#fdebc4", `${at(240, 142, 0.86, bike("#b0705c", true))}${tag(240, 32, "50 €")}${hand(150, 290, "#3f6b57")}${at(262, 288, 0.62, note("50", "#e09a4a"))}`),
  "mano-regalar": tile("#f9e2dc", `${g("jersey", 240, 130, 0.72)}${P("M130 180 H350 L336 306 H144 Z", "#c99a63")}${P("M130 180 L96 214 L138 226 Z M350 180 L384 214 L342 226 Z", "#b98650")}${P("M240 284 C196 254 204 220 224 220 Q236 220 240 234 Q244 220 256 220 C276 220 284 254 240 284 Z", "#d8402b")}`),
  "mano-reciclar": tile("#e3efdc", at(240, 190, 1.1, recycle)),
  "mano-tirar": tile("#e6e6ea", `${g("camiseta", 250, 78, 0.5, 22)}${at(240, 222, 1.05, bin)}`),
  "mano-planeta": tile("#d9ecf5", `${C(240, 180, 124, "#3fa9d0")}${P("M150 100 Q196 60 236 74 Q256 100 226 120 Q236 146 200 160 Q170 190 150 168 Q124 140 150 100 Z M262 176 Q312 150 350 182 Q352 236 308 266 Q276 264 280 228 Q250 208 262 176 Z M176 250 Q206 236 222 262 Q222 292 204 296 Q172 280 176 250 Z", "#6db86a")}${C(200, 176, 11, "#2a3a4a")}${C(280, 176, 11, "#2a3a4a")}${L("M196 210 Q240 252 284 210", "#2a3a4a", 9)}`),
  "mano-mercadillo": `${R(0, 0, 480, 360, "#cfe8f5")}${sunRays(430, 44, 30, 42, 12, "#f7c64a", 5)}${C(430, 44, 24, "#f9b934")}${paula(90, 176, 0.62)}${martin(390, 178, 0.62)}${R(20, 236, 440, 124, "#b77d4f")}${R(10, 226, 460, 18, "#d9a46e", 4)}${Array.from({ length: 8 }, (_, i) => P(`M${120 + i * 30} 24 h30 v40 q-15 18 -30 0 Z`, i % 2 ? "#fff" : "#d8402b")).join("")}${L("M124 60 V226 M356 60 V226", "#8a5a3c", 7)}${g("chaqueta", 190, 130, 0.42)}${g("vestido", 290, 130, 0.42)}${at(92, 312, 0.36, bike("#3f8f6b", true))}${at(240, 300, 0.42, purse)}${g("zapatos", 384, 292, 0.36)}${tag(190, 206, "12 €")}${tag(290, 206, "8 €")}${tag(92, 262, "45 €")}${tag(300, 264, "10 €")}${tag(404, 338, "15 €")}`,
  // Lesson 6: diálogo en la tienda
  "dialogo-ayuda": talk("clerk", "¿Qué desea?", { w: 210, size: 28 }),
  "dialogo-busco": talk("paula", "Busco una chaqueta.", { w: 300 }),
  "dialogo-mirando": talk("martin", "Solo estoy mirando.", { client: martin, item: null, w: 295 }),
  "dialogo-bonita": talk("paula", "¡Qué bonita!", { w: 220, size: 28 }),
  "dialogo-bonita-q": talk("paula", "¡…!", { w: 110, size: 34 }),
  "dialogo-llevo": talk("paula", "Me la llevo.", { w: 220, size: 28, item: null, extra: at(240, 246, 0.44, bag()) + at(196, 284, 0.26, bankCard) }),
  "dialogo-lo-siento": talk("clerk", "Lo siento, no hay.", { w: 280 }),
  "dialogo-perdon": `${R(0, 0, 480, 360, "#fbeedb")}${martin(140, 180, 0.72, { mood: "nervous" })}${person(360, 180, 0.72, { hair: "#c9c4bd", style: "bun", shirt: "#c94f86", old: true })}${R(0, 326, 480, 34, "#d8b48c")}${at(250, 300, 0.4, bag("#2f86c9"), 74)}${bubble(24, 16, 170, "¡Perdón!", 30, "left", { x: 140, y: 106 })}`,
  "dialogo-perdon-q": `${R(0, 0, 480, 360, "#fbeedb")}${martin(140, 180, 0.72, { mood: "nervous" })}${person(360, 180, 0.72, { hair: "#c9c4bd", style: "bun", shirt: "#c94f86", old: true })}${R(0, 326, 480, 34, "#d8b48c")}${at(250, 300, 0.4, bag("#2f86c9"), 74)}${bubble(60, 16, 110, "¡…!", 32, "left", { x: 140, y: 106 })}`,
  "dialogo-tallas": `${R(0, 0, 480, 360, "#dcecf7")}${L("M20 40 H460", "#8a8f98", 8)}${[[74, 0.44, "S"], [212, 0.58, "M"], [378, 0.74, "L"]].map(([x, s, t]) => `${L(`M${x} 40 V${168 - 98 * s}`, "#8a8f98", 5)}${g("camiseta", x, 168, s)}${X(x, 182, t, 60 * s, "#7a4a08")}`).join("")}${[[74, "S"], [212, "M"], [378, "L"]].map(([x, t]) => C(x, 312, 28, "#fff") + X(x, 323, t, 32)).join("")}`,
  // Lesson 7: Día de los Muertos
  "muertos-altar": `${R(0, 0, 480, 360, "#6a3560")}${paper(6)}${R(110, 176, 260, 60, "#e2578f")}${R(60, 236, 360, 60, "#f28c28")}${R(10, 296, 460, 64, "#7d5bb0")}${frame(196, 134, 0.5, gran)}${frame(284, 134, 0.5, grandpa)}${at(138, 142, 0.32, candle)}${at(342, 142, 0.32, candle)}${at(106, 212, 0.26, skull())}${at(374, 212, 0.26, skull())}${at(240, 216, 0.4, bread)}${[40, 80, 120, 160, 320, 360, 400, 440].map((x) => at(x, 282, 0.3, marigold())).join("")}${at(200, 262, 0.32, candle)}${at(280, 262, 0.32, candle)}${[60, 150, 240, 330, 420].map((x) => at(x, 336, 0.34, marigold())).join("")}`,
  "muertos-calavera": tile("#f6dcea", at(240, 184, 1.32, skull())),
  "muertos-flor": tile("#e3efdc", `${L("M240 190 V340 M240 290 Q200 280 184 250 M240 300 Q284 290 298 262", "#3f8f4a", 12)}${at(240, 146, 1.9, marigold())}`),
  "muertos-vela": tile("#e8e0f2", `${C(240, 90, 78, "#f7c64a", 'opacity=".3"')}${at(240, 190, 1.25, candle)}`),
  "muertos-pan": tile("#dbe8f3", at(240, 190, 1.35, bread)),
  "muertos-papel": `${R(0, 0, 480, 360, "#fdf0d5")}${paper(34, 4, 1.35)}${paper(196, 4, 1.35)}`,
  "muertos-foto": tile("#f3e6c9", `${frame(240, 180, 1.8, gran)}`),
  "muertos-catrina": `${R(0, 0, 480, 360, "#fbe0c9")}${P("M120 360 C124 300 160 272 212 264 H268 C320 272 356 300 360 360 Z", "#7d2a5a")}${R(222, 236, 36, 40, "#fffaf0")}${at(240, 170, 0.86, skull())}<ellipse cx="240" cy="92" rx="176" ry="32" fill="#7d2a5a"/>${P("M156 88 Q160 22 240 22 Q320 22 324 88 Q240 108 156 88 Z", "#9c3f76")}${at(168, 76, 0.5, marigold())}${at(214, 62, 0.42, marigold())}${at(306, 74, 0.4, marigold())}${[180, 210, 240, 270, 300].map((x) => C(x, 288 + (x === 240 ? 12 : x === 210 || x === 270 ? 8 : 0), 9, "#f7d14a")).join("")}`,
  "muertos-cementerio": `${R(0, 0, 480, 360, "#2c3f63")}${C(400, 62, 30, "#fdf1c7")}${P("M0 220 Q240 190 480 220 V360 H0 Z", "#4f7a4e")}${[90, 240, 390].map((x) => `${P(`M${x - 44} 270 V180 Q${x} 128 ${x + 44} 180 V270 Z`, "#cfd3d8")}${L(`M${x} 168 V216 M${x - 16} 184 H${x + 16}`, "#8a93a0", 8)}${[-36, -12, 12, 36].map((d) => at(x + d, 274, 0.26, marigold())).join("")}`).join("")}${[40, 165, 315, 440].map((x) => C(x, 268, 34, "#f7c64a", 'opacity=".25"') + at(x, 290, 0.34, candle)).join("")}`,
  // Lesson 8: marcas (no logos)
  "marca-tienda": `${R(0, 0, 480, 360, "#cfe8f5")}${R(30, 40, 420, 290, "#efe6da")}${R(30, 40, 420, 52, "#2a2f3a")}${R(50, 110, 130, 220, "#fff")}${R(300, 110, 130, 220, "#fff")}${R(200, 130, 80, 200, "#7e97a8")}${L("M240 130 V330", "#efe6da", 5)}${g("abrigo", 115, 216, 0.6)}${g("vestido", 365, 216, 0.6)}${R(0, 330, 480, 30, "#b8bec6")}`,
  "marca-caramelo": tile("#fdebc4", `${at(190, 170, 0.95, lolly, -14)}${at(304, 180, 0.8, lolly.replaceAll("#e2483a", "#3f9b5a"), 16)}`),
  "marca-coche": tile("#dbe8f3", at(240, 190, 1.15, car)),
  "marca-bolso": tile("#dff0e4", at(240, 186, 1.2, purse)),
  "marca-almacenes": `${R(0, 0, 480, 360, "#cfe8f5")}${R(70, 30, 340, 300, "#e9e3d6")}${R(70, 30, 340, 30, "#3f8f4a")}${[0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((c) => R(88 + c * 63, 76 + r * 54, 50, 38, "#8fb9d6", 3)).join("")).join("")}${R(88, 244, 108, 86, "#fff")}${R(284, 244, 108, 86, "#fff")}${R(210, 250, 60, 80, "#7e97a8")}${g("vestido", 116, 288, 0.24)}${g("zapatos", 164, 294, 0.18)}${at(312, 290, 0.24, purse)}${at(362, 290, 0.26, lolly)}${R(0, 330, 480, 30, "#b8bec6")}`,
  "marca-supermercado": `${R(0, 0, 480, 360, "#eef5ea")}${shelf(96, fruit(40, 96, "#f28c28") + fruit(186, 96, "#d8402b") + fruit(332, 96, "#7cb342"))}${shelf(196, [40, 76, 112, 148].map((x) => R(x, 136, 28, 60, "#fff", 5, 'stroke="#2f86c9" stroke-width="4"') + R(x, 156, 28, 18, "#2f86c9")).join("") + [200, 244, 288].map((x) => P(`M${x} 196 V160 Q${x + 18} 138 ${x + 36} 160 V196 Z`, "#c9803a")).join("") + [346, 380, 414].map((x) => R(x, 150, 26, 46, "#e2483a", 5) + R(x, 164, 26, 14, "#fff")).join(""))}${at(240, 276, 0.72, cart)}${C(232, 250, 14, "#f28c28")}${C(262, 250, 14, "#d8402b")}`,
  "marca-mapa": map(true),
  "marca-mapa-numeros": map(false),
};
