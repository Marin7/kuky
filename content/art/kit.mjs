// Picture kit for lesson illustrations: 480x360 scenes in one flat style. Pure functions returning SVG strings.
// paula(cx, hy, s, {arm, sleep}) · martin(cx, hy, s, {arm, sleep})  head centre at (cx, hy); s ≈ 0.9 for two people in a scene,
//   0.72 small, 0.56 in bed; arm: "wave" | "waveLeft" | "cup" | null
// chica(x, baseY, s)  the grey cat, sitting on baseY; s ≈ 0.35
// bubble(x, y, w, text, size, "left"|"right", {x, y})  speech bubble; the last argument is the point its tail aims at
// Props: sunRays, stars, face (with smile/flat/sad), pin, house, student (seen from behind), tiles
// Backdrops (draw first): kitchen(), classroom()
const SKIN = "#efbb97", SKIN_D = "#e3a984";
const P_HAIR = "#2b1d17", P_HAIR2 = "#3a2820";
const P_SHIRT = "#8fb4e3", P_SHIRT_L = "#a9c6ec", P_SHIRT_D = "#7a9fd1";
const M_SKIN = "#e9b48f", M_SKIN_D = "#d99d78", M_HAIR = "#3a2a20", HOODIE = "#3f6b57", HOODIE_D = "#335a48";

function arm(kind, sleeve, skin) {
  if (kind === "wave" || kind === "waveLeft") {
    const g = `<path d="M48 92 Q78 60 84 6" stroke="${sleeve}" stroke-width="26" fill="none" stroke-linecap="round"/>
      <circle cx="86" cy="-6" r="15" fill="${skin}"/>
      <path d="M74 -14 L72 -30 M84 -20 L84 -36 M94 -16 L98 -31" stroke="${skin}" stroke-width="7" stroke-linecap="round"/>
      <path d="M108 -30 q10 8 6 20 M116 -44 q16 14 10 34" stroke="#c9b8a8" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    return kind === "waveLeft" ? `<g transform="scale(-1 1)">${g}</g>` : g;
  }
  if (kind === "cup") {
    return `<path d="M60 100 Q92 182 44 152" stroke="${sleeve}" stroke-width="24" fill="none" stroke-linecap="round"/>
      <circle cx="40" cy="146" r="13" fill="${skin}"/>
      <path d="M4 116 L42 116 L38 158 Q37 164 30 164 L16 164 Q9 164 8 158 Z" fill="#fff" stroke="#d9c7b5" stroke-width="2"/>
      <path d="M6 124 q-16 2 -14 16 q2 10 14 8" stroke="#fff" stroke-width="6" fill="none"/>
      <ellipse cx="23" cy="118" rx="17" ry="3.5" fill="#7a4a2c"/>
      <path d="M16 108 q-6 -9 2 -18 M28 108 q-6 -10 2 -20" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".95"/>
      <path d="M32 140 q10 -2 14 4 M32 150 q10 -2 14 4" stroke="${skin}" stroke-width="8" stroke-linecap="round"/>`;
  }
  return "";
}

const openEyes = (dx, iris = "#3b2418") => `
  <ellipse cx="${-dx}" cy="-10" rx="5" ry="5.5" fill="${iris}"/><ellipse cx="${dx}" cy="-10" rx="5" ry="5.5" fill="${iris}"/>
  <circle cx="${-dx + 1.5}" cy="-11.5" r="1.6" fill="#fff"/><circle cx="${dx + 1.5}" cy="-11.5" r="1.6" fill="#fff"/>`;
const closedEyes = (dx, color) => `
  <path d="M${-dx - 7} -10 Q${-dx} -4 ${-dx + 7} -10 M${dx - 7} -10 Q${dx} -4 ${dx + 7} -10" stroke="${color}" stroke-width="3" fill="none" stroke-linecap="round"/>`;

export function paula(cx, hy, s = 1, { arm: a = null, sleep = false } = {}) {
  return `<g transform="translate(${cx} ${hy}) scale(${s})">
    <path d="M-58 -10 C-66 -62 -36 -86 0 -86 C36 -86 66 -62 58 -10 C64 30 72 70 70 104 C74 120 60 132 48 124 L-48 124 C-60 132 -74 120 -70 104 C-72 70 -64 30 -58 -10 Z" fill="${P_HAIR}"/>
    <path d="M-70 100 C-76 116 -66 128 -54 126 C-60 118 -60 110 -56 102 Z M70 100 C76 116 66 128 54 126 C60 118 60 110 56 102 Z" fill="${P_HAIR2}"/>
    <path d="M-16 40 L16 40 L18 80 L-18 80 Z" fill="${SKIN_D}"/>
    <path d="M-100 210 C-98 130 -74 98 -32 88 L-14 82 L0 106 L14 82 L32 88 C74 98 98 130 100 210 Z" fill="${P_SHIRT}"/>
    <path d="M-14 80 L-30 92 L-10 118 L0 106 Z" fill="${P_SHIRT_L}" stroke="${P_SHIRT_D}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M14 80 L30 92 L10 118 L0 106 Z" fill="${P_SHIRT_L}" stroke="${P_SHIRT_D}" stroke-width="2" stroke-linejoin="round"/>
    <line x1="0" y1="106" x2="0" y2="210" stroke="${P_SHIRT_D}" stroke-width="2"/>
    <circle cx="0" cy="134" r="3.5" fill="#eef4fc"/><circle cx="0" cy="162" r="3.5" fill="#eef4fc"/>
    ${arm(a, P_SHIRT, SKIN)}
    <path d="M-44 -20 C-44 -54 -24 -66 0 -66 C24 -66 44 -54 44 -20 L44 6 C44 40 24 60 0 60 C-24 60 -44 40 -44 6 Z" fill="${SKIN}"/>
    <path d="M0 -76 C-30 -76 -52 -56 -52 -14 C-52 14 -54 40 -50 64 C-60 40 -62 10 -60 -16 C-58 -56 -34 -82 0 -82 Z" fill="${P_HAIR}"/>
    <path d="M0 -76 C30 -76 52 -56 52 -14 C52 14 54 40 50 64 C60 40 62 10 60 -16 C58 -56 34 -82 0 -82 Z" fill="${P_HAIR}"/>
    <path d="M0 -74 C-20 -68 -36 -54 -42 -26 C-46 -40 -40 -62 -22 -72 Z" fill="${P_HAIR2}"/>
    <path d="M0 -74 C20 -68 36 -54 42 -26 C46 -40 40 -62 22 -72 Z" fill="${P_HAIR2}"/>
    <path d="M0 -76 C-14 -70 -26 -58 -34 -40 C-30 -60 -18 -72 0 -76 Z" fill="${P_HAIR}"/>
    <path d="M0 -76 C14 -70 26 -58 34 -40 C30 -60 18 -72 0 -76 Z" fill="${P_HAIR}"/>
    <circle cx="-46" cy="18" r="9" fill="#b5523b"/><circle cx="-46" cy="18" r="3" fill="#f3c98b"/>
    <circle cx="46" cy="18" r="9" fill="#b5523b"/><circle cx="46" cy="18" r="3" fill="#f3c98b"/>
    <path d="M-28 -24 Q-19 -30 -9 -25 M9 -25 Q19 -30 28 -24" stroke="${P_HAIR}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    ${sleep ? closedEyes(18, P_HAIR) : openEyes(18)}
    <path d="M0 -4 Q-3 8 -6 12 Q-1 15 5 12" stroke="#cf8d6a" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="-30" cy="12" rx="9" ry="6" fill="#e8907a" opacity=".45"/><ellipse cx="30" cy="12" rx="9" ry="6" fill="#e8907a" opacity=".45"/>
    ${sleep
      ? `<path d="M-8 28 Q0 33 8 28" stroke="#c62f3a" stroke-width="3.5" fill="none" stroke-linecap="round"/>`
      : `<path d="M-18 22 Q0 20 18 22 Q15 42 0 43 Q-15 42 -18 22 Z" fill="#c62f3a"/>
         <path d="M-13 24.5 Q0 23 13 24.5 Q12 32 0 33 Q-12 32 -13 24.5 Z" fill="#fff"/>`}
  </g>`;
}

// Martin from his avatar (400-unit circle, head centre ~ (200,170)), rescaled to Paula's head size.
export function martin(cx, hy, s = 1, { arm: a = null, sleep = false } = {}) {
  const k = 0.733;
  const face = `<g transform="scale(${k}) translate(-200 -170)">
    <path d="M176 236 L224 236 L226 296 L174 296 Z" fill="${M_SKIN_D}"/>
    <path d="M60 460 C60 330 92 292 150 282 L250 282 C308 292 340 330 340 460 Z" fill="${HOODIE}"/>
    <path d="M150 282 Q200 330 250 282 L240 278 Q200 312 160 278 Z" fill="${HOODIE_D}"/>
    <path d="M168 282 L200 318 L232 282 Z" fill="#e8e3d8"/>
    <path d="M182 300 L178 350 M218 300 L222 350" stroke="#e8e3d8" stroke-width="4" stroke-linecap="round"/>
  </g>`;
  const head = `<g transform="scale(${k}) translate(-200 -170)">
    <ellipse cx="134" cy="178" rx="12" ry="17" fill="${M_SKIN}"/>
    <ellipse cx="266" cy="178" rx="12" ry="17" fill="${M_SKIN}"/>
    <path d="M140 138 C140 98 168 84 200 84 C232 84 260 98 260 138 L260 180 C260 226 232 254 200 254 C168 254 140 226 140 180 Z" fill="${M_SKIN}"/>
    <path d="M146 196 C150 236 176 254 200 254 C224 254 250 236 254 196 C246 214 232 226 200 228 C168 226 154 214 146 196 Z" fill="${M_HAIR}" opacity=".28"/>
    <path d="M136 150 C130 100 160 70 202 70 C246 70 272 98 264 150 C258 128 250 116 236 110 C214 122 178 124 156 112 C146 122 140 134 136 150 Z" fill="${M_HAIR}"/>
    <path d="M156 112 C176 96 214 92 236 110 C220 102 186 100 156 112 Z" fill="#4c382b"/>
    <path d="M160 146 Q174 139 190 144 M210 144 Q226 139 240 146" stroke="${M_HAIR}" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${sleep
      ? `<path d="M164 168 Q174 176 184 168 M216 168 Q226 176 236 168" stroke="${M_HAIR}" stroke-width="4" fill="none" stroke-linecap="round"/>`
      : `<ellipse cx="174" cy="167" rx="6" ry="6.5" fill="#3b2418"/><ellipse cx="226" cy="167" rx="6" ry="6.5" fill="#3b2418"/>
         <circle cx="176" cy="165" r="2" fill="#fff"/><circle cx="228" cy="165" r="2" fill="#fff"/>`}
    <path d="M200 176 Q196 194 192 198 Q198 202 206 198" stroke="#c98a66" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${sleep
      ? `<path d="M190 218 Q200 224 210 218" stroke="#9a4a3a" stroke-width="4" fill="none" stroke-linecap="round"/>`
      : `<path d="M176 212 Q200 234 224 212 Q200 224 176 212 Z" fill="#fff" stroke="#9a4a3a" stroke-width="4" stroke-linejoin="round"/>`}
  </g>`;
  return `<g transform="translate(${cx} ${hy}) scale(${s})">${face}${arm(a, HOODIE, M_SKIN)}${head}</g>`;
}

// Chica sitting; (x, baseY) is the middle of the bottom of her body.
export function chica(x, baseY, s = 1) {
  const FUR = "#9a9ea6", FUR_D = "#6f747c", FUR_L = "#e9e6e1";
  return `<g transform="translate(${x - 200 * s} ${baseY - 400 * s}) scale(${s})">
    <path d="M290 400 C330 360 360 320 340 280 C330 262 312 270 318 288 C326 314 300 350 270 380 Z" fill="${FUR}"/>
    <path d="M110 400 C104 320 140 262 200 262 C260 262 296 320 290 400 Z" fill="${FUR}"/>
    <path d="M160 400 C156 340 176 300 200 300 C224 300 244 340 240 400 Z" fill="${FUR_L}"/>
    <path d="M128 316 q14 6 22 0 M124 346 q16 6 26 0 M272 316 q-14 6 -22 0 M276 346 q-16 6 -26 0" stroke="${FUR_D}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M118 120 L128 40 L182 96 Z" fill="${FUR}"/><path d="M282 120 L272 40 L218 96 Z" fill="${FUR}"/>
    <path d="M132 108 L138 62 L168 96 Z" fill="#f2b5b5"/><path d="M268 108 L262 62 L232 96 Z" fill="#f2b5b5"/>
    <ellipse cx="200" cy="176" rx="96" ry="88" fill="${FUR}"/>
    <path d="M200 92 L200 122 M178 96 L184 124 M222 96 L216 124" stroke="${FUR_D}" stroke-width="7" stroke-linecap="round"/>
    <path d="M106 172 q16 -4 26 4 M294 172 q-16 -4 -26 4" stroke="${FUR_D}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <ellipse cx="200" cy="214" rx="50" ry="40" fill="${FUR_L}"/>
    <ellipse cx="164" cy="170" rx="17" ry="20" fill="#8cc46a"/><ellipse cx="236" cy="170" rx="17" ry="20" fill="#8cc46a"/>
    <ellipse cx="164" cy="172" rx="6" ry="15" fill="#1f2a1a"/><ellipse cx="236" cy="172" rx="6" ry="15" fill="#1f2a1a"/>
    <circle cx="169" cy="163" r="4" fill="#fff"/><circle cx="241" cy="163" r="4" fill="#fff"/>
    <path d="M190 200 L210 200 L200 212 Z" fill="#e48a95"/>
    <path d="M200 212 Q200 226 186 228 M200 212 Q200 226 214 228" stroke="#5a5050" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <path d="M150 206 L96 196 M150 216 L94 220 M250 206 L304 196 M250 216 L306 220" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"/>
    <path d="M150 400 q0 -20 22 -20 q22 0 22 20 Z M206 400 q0 -20 22 -20 q22 0 22 20 Z" fill="${FUR_L}"/>
  </g>`;
}


export function bubble(x, y, w, text, size = 30, tail = "left", tip = null) {
  const h = size + 30;
  // tip = {x, y}: the tail points exactly there (its base sits on the bubble right above it).
  const tx = tip ? Math.min(Math.max(tip.x, x + 30), x + w - 30) : tail === "left" ? x + 26 : x + w - 26;
  const tdx = tip ? tip.x - tx : tail === "left" ? -22 : 22;
  return `<g>
    <path d="M${tx - 10} ${y + h - 2} L${tx + tdx} ${tip ? tip.y : y + h + 24} L${tx + 12} ${y + h - 2} Z" fill="#fff" stroke="#e2d3c4" stroke-width="2.5" stroke-linejoin="round"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="#fff" stroke="#e2d3c4" stroke-width="2.5"/>
    <path d="M${tx - 9} ${y + h - 3.5} L${tx + 11} ${y + h - 3.5}" stroke="#fff" stroke-width="4"/>
    <text x="${x + w / 2}" y="${y + h / 2 + size * 0.36}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="${size}" fill="#b5381f">${text}</text>
  </g>`;
}

export const sunRays = (cx, cy, r1, r2, n, color, w = 6) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return `<line x1="${cx + Math.cos(a) * r1}" y1="${cy + Math.sin(a) * r1}" x2="${cx + Math.cos(a) * r2}" y2="${cy + Math.sin(a) * r2}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
  }).join("");

export const stars = (pts) =>
  pts.map(([x, y], i) => `<path d="M${x} ${y - 6} L${x + 1.6} ${y - 1.6} L${x + 6} ${y} L${x + 1.6} ${y + 1.6} L${x} ${y + 6} L${x - 1.6} ${y + 1.6} L${x - 6} ${y} L${x - 1.6} ${y - 1.6} Z" fill="#fdf1c7" opacity="${i % 2 ? 0.7 : 1}"/>`).join("");

export const serif = `font-family="Georgia, 'Times New Roman', serif"`;
export const sans = `font-family="Arial, Helvetica, sans-serif"`;

export const face = (cx, cy, r, fill, mouth, ring) => `<g>
  ${ring ? `<circle cx="${cx}" cy="${cy}" r="${r + 9}" fill="none" stroke="#3f9b5a" stroke-width="6"/>` : ""}
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>
  <circle cx="${cx - r * 0.35}" cy="${cy - r * 0.2}" r="${r * 0.11}" fill="#3b2a1a"/>
  <circle cx="${cx + r * 0.35}" cy="${cy - r * 0.2}" r="${r * 0.11}" fill="#3b2a1a"/>
  <path d="${mouth(cx, cy, r)}" stroke="#3b2a1a" stroke-width="${r * 0.1}" fill="none" stroke-linecap="round"/>
</g>`;
export const smile = (x, y, r) => `M${x - r * 0.45} ${y + r * 0.2} Q${x} ${y + r * 0.65} ${x + r * 0.45} ${y + r * 0.2}`;
export const flat = (x, y, r) => `M${x - r * 0.4} ${y + r * 0.35} L${x + r * 0.4} ${y + r * 0.35}`;
export const sad = (x, y, r) => `M${x - r * 0.4} ${y + r * 0.5} Q${x} ${y + r * 0.15} ${x + r * 0.4} ${y + r * 0.5}`;

export const pin = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
  <ellipse cx="0" cy="4" rx="14" ry="5" fill="#000" opacity=".15"/>
  <path d="M0 0 C-10 -18 -26 -30 -26 -48 A26 26 0 0 1 26 -48 C26 -30 10 -18 0 0 Z" fill="#d8402b"/>
  <circle cx="0" cy="-48" r="10" fill="#fff"/>
</g>`;

export const house = (x, y, w, wall, roof, lit = "#ffe08a") => `<g transform="translate(${x} ${y})">
  <path d="M-8 0 L${w / 2} ${-w * 0.45} L${w + 8} 0 Z" fill="${roof}"/>
  <rect x="0" y="0" width="${w}" height="${w * 0.75}" fill="${wall}"/>
  <rect x="${w * 0.14}" y="${w * 0.14}" width="${w * 0.24}" height="${w * 0.22}" fill="${lit}"/>
  <rect x="${w * 0.62}" y="${w * 0.14}" width="${w * 0.24}" height="${w * 0.22}" fill="${lit}"/>
  <rect x="${w * 0.4}" y="${w * 0.42}" width="${w * 0.2}" height="${w * 0.33}" fill="#8a5a3c"/>
</g>`;

export const tiles = (y0, y1) => {
  let s = "";
  for (let y = y0; y < y1; y += 22) for (let x = (y / 22) % 2 ? -14 : 0; x < 480; x += 28)
    s += `<rect x="${x + 1}" y="${y + 1}" width="26" height="20" rx="2" fill="#e6f0ee"/>`;
  return `<rect y="${y0}" width="480" height="${y1 - y0}" fill="#cfe0dc"/>${s}`;
};

// A student seen from behind, at a desk in the front row (cropped by the bottom edge).
export const student = (x, hair, shirt, { ponytail = false, skin = "#e9b48f" } = {}) => `<g>
  <ellipse cx="${x}" cy="392" rx="66" ry="54" fill="${shirt}"/>
  <rect x="${x - 12}" y="326" width="24" height="26" fill="${skin}"/>
  <ellipse cx="${x - 37}" cy="312" rx="7" ry="10" fill="${skin}"/><ellipse cx="${x + 37}" cy="312" rx="7" ry="10" fill="${skin}"/>
  <ellipse cx="${x}" cy="304" rx="37" ry="40" fill="${hair}"/>
  ${ponytail ? `<path d="M${x - 8} 326 Q${x - 14} 352 ${x} 360 Q${x + 14} 352 ${x + 8} 326 Z" fill="${hair}"/><circle cx="${x}" cy="326" r="6" fill="#d8402b"/>` : ""}
</g>`;

/** Morning kitchen with the rising sun in the window. */
export const kitchen = () => `
    <rect width="480" height="360" fill="#f7ecd9"/>
    ${tiles(150, 250)}
    <g fill="#c98f5e"><rect x="-10" y="0" width="160" height="96" rx="6"/><rect x="330" y="0" width="160" height="96" rx="6"/></g>
    <g fill="#b77d4f"><rect x="6" y="10" width="62" height="74" rx="4"/><rect x="76" y="10" width="62" height="74" rx="4"/>
      <rect x="342" y="10" width="62" height="74" rx="4"/><rect x="412" y="10" width="62" height="74" rx="4"/></g>
    <g fill="#e8c46a"><rect x="58" y="40" width="4" height="16" rx="2"/><rect x="82" y="40" width="4" height="16" rx="2"/>
      <rect x="394" y="40" width="4" height="16" rx="2"/><rect x="418" y="40" width="4" height="16" rx="2"/></g>
    <g transform="translate(178 22)">
      <rect width="124" height="118" rx="6" fill="#fff"/>
      <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe3f5"/><stop offset="1" stop-color="#fff1c9"/></linearGradient></defs>
      <clipPath id="win"><rect x="8" y="8" width="108" height="102"/></clipPath>
      <rect x="8" y="8" width="108" height="102" fill="url(#sky)"/>
      <g clip-path="url(#win)">
      ${sunRays(62, 96, 30, 42, 10, "#f7c64a", 4)}
      <circle cx="62" cy="96" r="24" fill="#f9b934"/>
      <path d="M8 96 Q40 84 70 98 T116 92 L116 110 L8 110 Z" fill="#9cc97a"/>
      </g>
      <path d="M62 8 V110 M8 58 H116" stroke="#fff" stroke-width="5"/>
      <rect x="-6" y="110" width="136" height="10" rx="3" fill="#e9dcc8"/>
      <path d="M100 110 q-4 -16 4 -22 q4 10 -4 22 M96 110 q-10 -10 -6 -20 q8 6 6 20" fill="#6aa04f"/>
      <rect x="92" y="100" width="16" height="12" rx="2" fill="#c0533b"/>
    </g>
    <rect y="246" width="480" height="14" fill="#e9dcc8"/>
    <rect y="260" width="480" height="100" fill="#c98f5e"/>
    <g fill="#b77d4f"><rect x="160" y="270" width="72" height="90" rx="4"/><rect x="248" y="270" width="72" height="90" rx="4"/></g>
    <g transform="translate(212 186)">
      <rect x="0" y="0" width="56" height="60" rx="8" fill="#3a3a40"/>
      <rect x="10" y="30" width="36" height="30" rx="4" fill="#5a5a62"/>
      <path d="M16 36 h24 l-3 20 h-18 Z" fill="#fff"/>
      <circle cx="44" cy="12" r="4" fill="#e8574a"/>
    </g>`;

/** Afternoon classroom: blackboard on the left, window on the right (add student(...) in the front row). */
export const classroom = () => `
    <rect width="480" height="360" fill="#f1e6d6"/>
    <rect y="250" width="480" height="110" fill="#d9c4a6"/>
    <g transform="translate(18 28)">
      <rect width="214" height="138" rx="6" fill="#8a5a3c"/>
      <rect x="9" y="9" width="196" height="120" rx="3" fill="#2f5b46"/>
      <text x="107" y="62" text-anchor="middle" font-family="Georgia, serif" font-size="28" fill="#f4f1e8">Español</text>
      <text x="107" y="104" text-anchor="middle" font-family="Georgia, serif" font-size="20" fill="#f4f1e8">a · e · i · o · u</text>
      <rect x="146" y="126" width="34" height="7" rx="2" fill="#f4f1e8"/>
    </g>
    <g transform="translate(328 28)">
      <rect width="136" height="118" rx="6" fill="#fff"/>
      <defs><linearGradient id="aft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf8a"/><stop offset="1" stop-color="#f59a6b"/></linearGradient>
        <clipPath id="w"><rect x="8" y="8" width="120" height="102"/></clipPath></defs>
      <rect x="8" y="8" width="120" height="102" fill="url(#aft)"/>
      <g clip-path="url(#w)">
        ${sunRays(88, 46, 22, 32, 10, "#fff3c4", 4)}
        <circle cx="88" cy="46" r="17" fill="#fff0b3"/>
        <g fill="#c8644a"><rect x="8" y="76" width="30" height="34"/><rect x="42" y="66" width="26" height="44"/><rect x="72" y="80" width="30" height="30"/><rect x="104" y="70" width="24" height="40"/></g>
      </g>
      <path d="M68 8 V110 M8 59 H128" stroke="#fff" stroke-width="5"/>
    </g>`;
