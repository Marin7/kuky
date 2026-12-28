// A1 · Unit 1 · Lesson 10 (el sustantivo): gente-<x> = people, animal-<x>, and more cosa-<x>. No words that give the answer away.
import { paula, person, chica, sunRays, bubble, sans } from "../kit.mjs";

const bg = (c) => `<rect width="480" height="360" fill="${c}"/>`;
const cafe = `${bg("#f3dfc4")}<rect x="0" y="40" width="480" height="10" fill="#a8744a"/><rect x="0" y="130" width="130" height="10" fill="#a8744a"/>
  <g fill="#fff"><rect x="22" y="16" width="30" height="24" rx="5"/><rect x="66" y="16" width="30" height="24" rx="5"/><rect x="24" y="106" width="30" height="24" rx="5"/></g><g fill="#6aa04f"><rect x="82" y="84" width="16" height="46" rx="6"/></g><g fill="#c0533b"><rect x="106" y="92" width="16" height="38" rx="6"/></g>`;
const waiter = (look) => `${cafe}${person(210, 140, 1.05, { ...look, shirt: "#ffffff" })}
  <path d="M150 262 L186 236 L210 262 L234 236 L270 262 V360 H150 Z" fill="#2f3440"/><path d="M210 240 l-22 -11 v22 Z M210 240 l22 -11 v22 Z" fill="#c9483a"/>
  <path d="M288 262 Q356 300 372 214" stroke="#fff" stroke-width="32" fill="none" stroke-linecap="round"/><path d="M288 262 Q356 300 372 214" stroke="#d9c7b5" stroke-width="1.5" fill="none"/>
  <circle cx="374" cy="196" r="16" fill="#efbb97"/><ellipse cx="376" cy="178" rx="88" ry="12" fill="#8b959f"/><ellipse cx="376" cy="174" rx="88" ry="12" fill="#c5ccd3"/>
  <path d="M318 130 H362 L356 166 Q354 172 348 172 H332 Q326 172 324 166 Z" fill="#fff" stroke="#d9c7b5" stroke-width="2"/><path d="M361 138 q16 0 12 12 q-3 9 -15 8" stroke="#fff" stroke-width="5" fill="none"/><ellipse cx="340" cy="131" rx="21" ry="4.5" fill="#7a4a2c"/>
  <path d="M396 104 H434 L428 172 H402 Z" fill="#f7b23c" stroke="#fff" stroke-width="3"/><path d="M420 104 L430 80" stroke="#d8402b" stroke-width="5" stroke-linecap="round"/>`;
const board = `${bg("#f1e6d6")}<rect x="20" y="20" width="440" height="220" rx="8" fill="#8a5a3c"/><rect x="32" y="32" width="416" height="196" rx="4" fill="#2f5b46"/>
  <text x="96" y="94" text-anchor="middle" ${sans} font-size="38" fill="#f4f1e8">A B C</text><text x="96" y="150" text-anchor="middle" ${sans} font-size="38" fill="#f4f1e8">1 2 3</text>`;
const desk = `<rect y="322" width="480" height="38" fill="#b77d4f"/><g transform="translate(350 262)"><rect y="40" width="100" height="20" rx="3" fill="#c0533b"/><rect x="8" y="20" width="86" height="20" rx="3" fill="#f9b934"/><circle cx="50" cy="3" r="17" fill="#d8402b"/><path d="M50 -12 q2 -10 10 -12" stroke="#5a7a3a" stroke-width="4" fill="none"/></g>`;
const tourist = (look) => `${bg("#bfe4f5")}${sunRays(66, 62, 38, 52, 12, "#f7c64a", 5)}<circle cx="66" cy="62" r="30" fill="#f9b934"/><rect y="210" width="480" height="150" fill="#f5dda4"/><rect y="180" width="480" height="40" fill="#3f9fd0"/>
  ${person(240, 158, 0.98, look)}
  <ellipse cx="240" cy="112" rx="88" ry="17" fill="#e3b965"/><path d="M190 110 Q192 56 240 56 Q288 56 290 110 Q240 124 190 110 Z" fill="#f0cd80"/><path d="M190 98 Q240 114 290 98 V110 Q240 124 190 110 Z" fill="#c9483a"/>
  <path d="M202 250 L218 300 M278 250 L262 300" stroke="#33383f" stroke-width="6"/><rect x="196" y="292" width="88" height="56" rx="9" fill="#33383f"/><rect x="224" y="282" width="32" height="14" rx="4" fill="#33383f"/><circle cx="240" cy="320" r="21" fill="#cfd4da"/><circle cx="240" cy="320" r="14" fill="#4f7fae"/><circle cx="235" cy="315" r="4" fill="#fff"/>
  <g transform="translate(382 190)"><path d="M0 0 L30 -9 L60 0 L90 -9 V62 L60 71 L30 62 L0 71 Z" fill="#cfe8c0" stroke="#8fae7c" stroke-width="2"/><path d="M8 48 L34 26 L56 42 L80 14" stroke="#d8402b" stroke-width="4" stroke-dasharray="7 5" fill="none"/></g>`;
const bagAt = (x, y, w, h, c) => `<g transform="translate(${x} ${y})"><path d="M${w * 0.35} 0 V-26 H${w * 0.65} V0" stroke="#6b4a36" stroke-width="8" fill="none"/><rect width="${w}" height="${h}" rx="12" fill="${c}"/><path d="M${w * 0.22} 0 V${h} M${w * 0.78} 0 V${h}" stroke="#000" stroke-opacity=".18" stroke-width="7"/><circle cx="18" cy="${h + 5}" r="8" fill="#33383f"/><circle cx="${w - 18}" cy="${h + 5}" r="8" fill="#33383f"/></g>`;
const tower = (x, y, w, c) => `<rect x="${x}" y="${y}" width="${w}" height="${300 - y}" fill="${c}"/>${Array.from({ length: Math.floor((280 - y) / 34) }, (_, r) => Array.from({ length: Math.floor(w / 26) }, (_, i) => `<rect x="${x + 9 + i * 25}" y="${y + 14 + r * 34}" width="14" height="18" fill="#fff3c4"/>`).join("")).join("")}`;
const note = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><ellipse cx="0" cy="0" rx="19" ry="14" transform="rotate(-20)"/><ellipse cx="72" cy="-12" rx="19" ry="14" transform="rotate(-20 72 -12)"/><path d="M11 -4 V-92 L90 -106 V-16 H82 V-78 L19 -67 V-4 Z"/></g>`;

export default {
  "gente-camarero": waiter({ hair: "#4a3324", style: "short", moustache: true }),
  "gente-camarera": waiter({ hair: "#7a3f22", style: "bun" }),
  "gente-profesor": `${board}${person(250, 146, 0.98, { hair: "#6b5a4e", style: "short", shirt: "#7a5fa0", glasses: true, beard: true })}${desk}`,
  "gente-profesora": `${board}${paula(250, 146, 0.98)}${desk}`,
  "gente-turista-el": tourist({ hair: "#c98a3a", style: "short", shirt: "#3f9b8a", beard: true }),
  "gente-turista-la": tourist({ hair: "#c98a3a", style: "long", shirt: "#e77f9b" }),
  "gente-hombre": `${bg("#dbe8f3")}${person(240, 140, 1.05, { hair: "#33261e", style: "short", shirt: "#4f7fae" })}`,
  "gente-mujer": `${bg("#f8e3dc")}${person(240, 140, 1.05, { hair: "#5a3222", style: "bob", shirt: "#d98a1f" })}`,
  "animal-gato": `${bg("#e3eed8")}<rect y="290" width="480" height="70" fill="#a9cf8a"/>${chica(240, 336, 0.82).replaceAll("#9a9ea6", "#e8973f").replaceAll("#6f747c", "#b9652a")}`,
  "animal-gata": `${bg("#f3ead9")}<rect y="290" width="480" height="70" fill="#dcc3a0"/>${chica(240, 336, 0.82)}`,
  "animal-perro": `${bg("#d9ecf6")}<rect y="290" width="480" height="70" fill="#a9cf8a"/>
    <path d="M316 300 Q386 280 372 214" stroke="#b9793f" stroke-width="22" fill="none" stroke-linecap="round"/><path d="M160 338 C152 240 190 200 240 200 C290 200 328 240 320 338 Z" fill="#c98a4b"/><path d="M204 338 C200 268 216 226 240 226 C264 226 280 268 276 338 Z" fill="#f6e3c8"/>
    <ellipse cx="194" cy="334" rx="32" ry="15" fill="#f6e3c8"/><ellipse cx="286" cy="334" rx="32" ry="15" fill="#f6e3c8"/>
    <path d="M166 120 C164 56 200 34 240 34 C280 34 316 56 314 120 C314 180 284 208 240 208 C196 208 166 180 166 120 Z" fill="#c98a4b"/>
    <path d="M182 52 C130 48 112 106 126 164 C132 184 160 178 166 150 C170 116 176 84 196 60 Z M298 52 C350 48 368 106 354 164 C348 184 320 178 314 150 C310 116 304 84 284 60 Z" fill="#8a5a2f"/>
    <path d="M240 36 C224 70 222 100 206 134 C184 184 210 206 240 206 C270 206 296 184 274 134 C258 100 256 70 240 36 Z" fill="#f6e3c8"/>
    <circle cx="204" cy="112" r="11" fill="#2b1d17"/><circle cx="276" cy="112" r="11" fill="#2b1d17"/><circle cx="208" cy="108" r="4" fill="#fff"/><circle cx="280" cy="108" r="4" fill="#fff"/>
    <path d="M226 172 Q240 212 254 172 Z" fill="#e8707c"/><path d="M240 150 V166 Q226 182 210 170 M240 166 Q254 182 270 170" stroke="#4a3324" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="240" cy="142" rx="19" ry="13" fill="#2b1d17"/>
    <path d="M186 206 Q240 236 294 206" stroke="#d8402b" stroke-width="13" fill="none" stroke-linecap="round"/><circle cx="240" cy="230" r="11" fill="#f2b632"/>`,

  "cosa-ciudad": `${bg("#cfe8f6")}${tower(14, 130, 84, "#7f97b5")}${tower(104, 70, 84, "#c9786a")}${tower(196, 150, 84, "#e0b061")}${tower(288, 40, 84, "#6d8fae")}${tower(380, 110, 84, "#a98bb8")}
    <rect y="298" width="480" height="62" fill="#6f7780"/><path d="M0 330 H480" stroke="#fff" stroke-width="5" stroke-dasharray="30 22"/>
    <g transform="translate(130 318)"><path d="M12 0 L28 -24 H72 L90 0 Z" fill="#d8402b"/><path d="M26 -2 L35 -18 H48 V-2 Z M54 -2 V-18 H68 L78 -2 Z" fill="#cfe8f6"/><rect y="-2" width="106" height="22" rx="8" fill="#d8402b"/><circle cx="26" cy="20" r="11" fill="#2b2f36"/><circle cx="82" cy="20" r="11" fill="#2b2f36"/></g>`,
  "cosa-universidad": `${bg("#dcebf5")}<rect y="300" width="480" height="60" fill="#a9cf8a"/><rect x="60" y="150" width="360" height="152" fill="#e9d3a8"/><path d="M150 152 L240 92 L330 152 Z" fill="#c9a86c"/><g fill="#fbf1dc"><rect x="166" y="152" width="18" height="150"/><rect x="204" y="152" width="18" height="150"/><rect x="258" y="152" width="18" height="150"/><rect x="296" y="152" width="18" height="150"/></g><rect x="224" y="224" width="32" height="78" fill="#7a4f32"/>
    <g fill="#6fa8d0"><rect x="78" y="172" width="26" height="38"/><rect x="118" y="172" width="26" height="38"/><rect x="78" y="236" width="26" height="38"/><rect x="118" y="236" width="26" height="38"/><rect x="336" y="172" width="26" height="38"/><rect x="376" y="172" width="26" height="38"/><rect x="336" y="236" width="26" height="38"/><rect x="376" y="236" width="26" height="38"/></g>
    <path d="M194 48 V70 Q240 92 286 70 V48 Z" fill="#23303f"/><path d="M240 10 L328 42 L240 74 L152 42 Z" fill="#33475c"/><path d="M240 42 L312 54 V88" stroke="#f2b632" stroke-width="5" fill="none"/><circle cx="312" cy="92" r="8" fill="#f2b632"/>`,
  "cosa-estacion": `${bg("#e6edf2")}<path d="M0 84 Q240 -46 480 84 V104 H0 Z" fill="#8fa6b8"/><path d="M60 92 V310 M420 92 V310" stroke="#6d8294" stroke-width="14"/><circle cx="240" cy="96" r="36" fill="#fff" stroke="#2f4a63" stroke-width="8"/><path d="M240 96 V72 M240 96 L256 104" stroke="#2f4a63" stroke-width="6" stroke-linecap="round"/>
    <rect y="306" width="480" height="54" fill="#c9bda9"/><rect y="306" width="480" height="8" fill="#f2b632"/><path d="M92 300 V182 Q92 158 116 158 H364 Q388 158 388 182 V300 Z" fill="#fff" stroke="#b9c4ce" stroke-width="3"/><rect x="92" y="262" width="296" height="24" fill="#c9483a"/>
    <g fill="#7fb8de"><rect x="110" y="178" width="58" height="50" rx="6"/><rect x="312" y="178" width="58" height="50" rx="6"/></g><g fill="#dfe6ec" stroke="#9fb0be" stroke-width="3"><rect x="186" y="174" width="52" height="122"/><rect x="242" y="174" width="52" height="122"/></g><g fill="#7fb8de"><rect x="196" y="186" width="32" height="44" rx="4"/><rect x="252" y="186" width="32" height="44" rx="4"/></g>`,
  "cosa-cancion": `${bg("#efe6f7")}<g stroke="#cbb8df" stroke-width="4" fill="none">${[110, 145, 180, 215, 250].map((y) => `<path d="M0 ${y} Q120 ${y - 40} 240 ${y} T480 ${y}"/>`).join("")}</g>${note(70, 240, 1.15, "#6c5fb0")}${note(206, 190, 1.15, "#d8574a")}${note(336, 270, 1.15, "#3f8f5f")}`,
  "cosa-problema": `${bg("#fbe3da")}<rect y="270" width="480" height="90" fill="#a9adb3"/><g transform="translate(70 62) rotate(3 170 200)"><path d="M46 108 L92 40 H232 L286 108 Z" fill="#4f7fae"/><path d="M76 104 L106 56 H160 V104 Z M174 104 V56 H222 L256 104 Z" fill="#d9eef8"/><rect x="0" y="100" width="340" height="84" rx="22" fill="#4f7fae"/><rect x="318" y="120" width="22" height="22" rx="6" fill="#ffe08a"/><circle cx="82" cy="186" r="38" fill="#2b2f36"/><circle cx="82" cy="186" r="16" fill="#cfd4da"/></g>
    <path d="M286 262 Q282 218 322 218 Q360 218 362 262 Q386 284 366 286 H276 Q256 284 286 262 Z" fill="#2b2f36"/><circle cx="324" cy="254" r="16" fill="#cfd4da"/><g fill="#d5d9de"><circle cx="400" cy="140" r="16"/><circle cx="424" cy="112" r="22"/><circle cx="446" cy="76" r="28"/></g>
    <path d="M70 18 L126 116 H14 Z" fill="#f2b632" stroke="#d8402b" stroke-width="9" stroke-linejoin="round"/><path d="M70 50 V82" stroke="#2b2b2b" stroke-width="10" stroke-linecap="round"/><circle cx="70" cy="100" r="6" fill="#2b2b2b"/>`,
  "cosa-idioma": `${bg("#e3f0ea")}${bubble(30, 34, 190, "¡Hola!", 44, "left")}${bubble(262, 88, 190, "Hello!", 44, "right")}${bubble(36, 162, 190, "Ciao!", 44, "left")}${bubble(262, 226, 190, "Bună!", 44, "right")}`,
  "cosa-viaje": `${bg("#dff0f7")}<circle cx="220" cy="196" r="132" fill="#7fb8de"/><path d="M176 84 C216 66 266 78 276 110 C286 138 256 146 246 170 C236 194 250 214 236 232 C218 248 192 240 186 214 C178 190 154 188 140 170 C126 146 140 104 176 84 Z M268 226 C296 216 322 226 318 252 C312 282 288 298 270 278 C258 262 256 236 268 226 Z" fill="#8cc271"/>
    <path d="M70 270 Q90 60 340 66" stroke="#d8402b" stroke-width="7" stroke-dasharray="16 13" fill="none"/><circle cx="70" cy="274" r="13" fill="#d8402b"/>
    <g transform="translate(388 74) scale(1.35)"><path d="M-46 -6 L-58 -30 H-44 L-26 -8 Z" fill="#d8574a"/><path d="M-50 -8 H28 Q54 -6 54 4 Q54 12 30 12 H-36 Q-50 10 -50 -8 Z" fill="#fff" stroke="#8aa4bd" stroke-width="2"/><path d="M-6 4 L-30 36 H-14 L20 4 Z" fill="#d8574a"/></g>`,
  "cosa-equipaje": `${bg("#eef2e6")}<rect y="300" width="480" height="60" fill="#d5d0c2"/>${bagAt(40, 130, 130, 170, "#3f8f5f")}${bagAt(190, 90, 140, 210, "#c9483a")}${bagAt(350, 190, 100, 110, "#f2b632")}`,
};
