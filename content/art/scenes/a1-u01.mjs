// Scenes of A1 · Unidad 1. Key = picture name in the image library.
import { paula, martin, chica, bubble, sunRays, stars, face, smile, flat, sad, pin, house, student, kitchen, classroom, serif, sans } from "../kit.mjs";

export default {
  "saludo-hola": `
    <rect width="480" height="360" fill="#f6e3d6"/>
    <circle cx="430" cy="60" r="28" fill="#fbeee4"/><circle cx="240" cy="330" r="40" fill="#fbeee4"/>
    ${paula(112, 205, 0.9, { arm: "wave" })}
    ${martin(378, 210, 0.9, { arm: "waveLeft" })}
    ${bubble(16, 22, 140, "¡Hola!", 32, "right")}
    ${bubble(324, 22, 140, "¡Hola!", 32, "left")}`,

  "saludo-noches": `
    <rect width="480" height="360" fill="#2f3b66"/>
    <g transform="translate(300 18)">
      <rect width="150" height="104" rx="6" fill="#8a6a5a"/>
      <rect x="8" y="8" width="134" height="88" rx="3" fill="#1d2b55"/>
      <circle cx="104" cy="44" r="22" fill="#fdf1c7"/><circle cx="116" cy="36" r="20" fill="#1d2b55"/>
      ${stars([[30, 30], [56, 64], [24, 78], [76, 24], [126, 80]])}
      <path d="M75 8 V96 M8 52 H142" stroke="#8a6a5a" stroke-width="5"/>
    </g>
    <rect x="150" y="128" width="320" height="120" rx="14" fill="#8a5a3c"/>
    <rect x="162" y="140" width="296" height="108" rx="10" fill="#a06a47"/>
    <ellipse cx="248" cy="226" rx="62" ry="22" fill="#f4efe6"/>
    <ellipse cx="372" cy="226" rx="62" ry="22" fill="#f4efe6"/>
    ${paula(248, 210, 0.56, { sleep: true })}
    ${martin(372, 212, 0.56, { sleep: true })}
    <rect y="318" width="480" height="42" fill="#4a3b52"/>
    <path d="M140 254 Q150 236 196 238 L432 238 Q474 236 480 254 L480 318 L140 318 Z" fill="#8fb4e3"/>
    <path d="M140 254 Q150 236 196 238 L432 238 Q474 236 480 254 L480 266 L140 266 Z" fill="#eef4fc"/>
    <path d="M200 286 h40 M290 296 h40 M380 284 h40" stroke="#7a9fd1" stroke-width="5" stroke-linecap="round"/>
    <text x="300" y="166" font-family="Georgia, serif" font-weight="700" font-size="20" fill="#fdf1c7">z</text>
    <text x="312" y="150" font-family="Georgia, serif" font-weight="700" font-size="26" fill="#fdf1c7">Z</text>
    <text x="424" y="164" font-family="Georgia, serif" font-weight="700" font-size="20" fill="#fdf1c7" opacity=".85">z</text>
    ${chica(78, 330, 0.34)}
    ${bubble(12, 100, 196, "¡Buenas noches!", 22, "left", { x: 80, y: 196 })}`,

  "saludo-dias": `
    ${kitchen()}
    ${paula(120, 196, 0.9, { arm: "cup" })}
    ${martin(360, 200, 0.9, { arm: "cup" })}
    ${bubble(8, 24, 186, "¡Buenos días!", 22, "right", { x: 136, y: 114 })}`,

  "saludo-luego": `
    <rect width="480" height="360" fill="#e6f0e4"/>
    <rect y="318" width="480" height="42" fill="#c9b49a"/>
    <g transform="translate(70 96)">
      <circle r="40" fill="#fff" stroke="#5c7d6a" stroke-width="6"/>
      ${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<line x1="${Math.cos(a) * 30}" y1="${Math.sin(a) * 30}" x2="${Math.cos(a) * 35}" y2="${Math.sin(a) * 35}" stroke="#5c7d6a" stroke-width="2.5" stroke-linecap="round"/>`; }).join("")}
      <line x1="0" y1="0" x2="0" y2="-22" stroke="#2f3e36" stroke-width="4" stroke-linecap="round"/>
      <line x1="0" y1="0" x2="18" y2="8" stroke="#2f3e36" stroke-width="3.5" stroke-linecap="round"/>
      <circle r="4" fill="#b5381f"/>
    </g>
    <rect x="264" y="34" width="190" height="326" fill="#9a6c45"/>
    <defs><linearGradient id="out" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe3f5"/><stop offset="1" stop-color="#fff6dc"/></linearGradient></defs>
    <rect x="276" y="46" width="166" height="314" fill="url(#out)"/>
    <path d="M276 300 Q340 284 442 296 L442 360 L276 360 Z" fill="#9cc97a"/>
    <ellipse cx="320" cy="120" rx="26" ry="10" fill="#fff"/><ellipse cx="400" cy="90" rx="20" ry="8" fill="#fff"/>
    ${paula(362, 200, 0.9, { arm: "waveLeft" })}
    <path d="M442 46 L478 30 L478 360 L442 360 Z" fill="#cfa173"/>
    <circle cx="468" cy="210" r="5" fill="#f2d16b"/>
    ${chica(96, 344, 0.36)}
    ${bubble(108, 50, 182, "¡Hasta luego!", 24, "right")}`,

  "saludo-tardes": `
    ${classroom()}
    ${paula(232, 186, 0.72, { arm: "waveLeft" })}
    ${student(64, "#5a3a22", "#e8574a")}
    ${student(184, "#e2b65c", "#6aa04f", { ponytail: true, skin: "#f1c6a6" })}
    ${student(304, "#1f1a18", "#f9b934", { skin: "#c98f6a" })}
    ${student(424, "#a8542e", "#8fb4e3", { skin: "#f1c6a6" })}
    ${bubble(282, 156, 186, "¡Buenas tardes!", 22, "left")}`,

  "saludo-adios": `
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4ebf7"/><stop offset="1" stop-color="#f6e3d6"/></linearGradient></defs>
    <rect width="480" height="360" fill="url(#g)"/>
    <g fill="#fff"><ellipse cx="250" cy="64" rx="36" ry="14"/><ellipse cx="274" cy="54" rx="22" ry="14"/><ellipse cx="440" cy="150" rx="30" ry="12"/></g>
    <g transform="translate(350 40) rotate(-12)">
      <path d="M0 10 L90 10 Q104 10 104 18 Q104 26 90 26 L0 26 Z" fill="#fff" stroke="#9fb3c4" stroke-width="2"/>
      <path d="M40 10 L22 -14 L36 -14 L62 10 Z M40 26 L22 50 L36 50 L62 26 Z M4 10 L-6 -6 L4 -6 L16 10 Z" fill="#8fb4e3"/>
      <circle cx="78" cy="18" r="3" fill="#7a9fd1"/><circle cx="66" cy="18" r="3" fill="#7a9fd1"/>
    </g>
    <path d="M340 76 q-40 20 -80 14" stroke="#fff" stroke-width="4" stroke-dasharray="6 10" fill="none" stroke-linecap="round"/>
    ${paula(104, 200, 0.86, { arm: "wave" })}
    ${martin(286, 204, 0.86, { arm: "wave" })}
    <g transform="translate(386 236)">
      <rect x="20" y="-18" width="44" height="22" rx="8" fill="none" stroke="#7a3b3b" stroke-width="7"/>
      <rect x="0" y="0" width="84" height="114" rx="12" fill="#c0533b"/>
      <rect x="20" y="0" width="8" height="114" fill="#a8432f"/><rect x="56" y="0" width="8" height="114" fill="#a8432f"/>
    </g>
    ${bubble(14, 22, 132, "¡Adiós!", 30, "right")}`,

  "pregunta-llamas": `
    <rect width="480" height="360" fill="#f6e3d6"/>
    <circle cx="420" cy="60" r="30" fill="#fbeee4"/><circle cx="60" cy="310" r="36" fill="#fbeee4"/>
    ${paula(150, 190, 0.95, { arm: "wave" })}
    <g transform="translate(282 92) rotate(5)">
      <rect width="176" height="150" rx="14" fill="#d8402b"/>
      <text x="88" y="34" text-anchor="middle" ${sans} font-weight="700" font-size="26" fill="#fff">HOLA</text>
      <text x="88" y="54" text-anchor="middle" ${sans} font-size="15" fill="#fff">me llamo</text>
      <rect x="10" y="64" width="156" height="72" rx="6" fill="#fff"/>
      <text x="88" y="114" text-anchor="middle" ${serif} font-style="italic" font-size="34" fill="#2b2b2b">Paula</text>
    </g>`,

  "pregunta-quetal": `
    <rect width="480" height="360" fill="#eaf3fb"/>
    ${paula(140, 196, 0.95)}
    ${bubble(214, 30, 196, "¡Bien, gracias!", 24, "left")}
    ${face(300, 190, 34, "#ffd25e", smile, true)}
    ${face(372, 214, 26, "#e9d9a6", flat, false)}
    ${face(430, 240, 22, "#e9d9a6", sad, false)}
    <path d="M276 248 l14 14 l26 -30" stroke="#3f9b5a" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,

  "pregunta-anos": `
    <rect width="480" height="360" fill="#fdf0e2"/>
    <g>
      <path d="M78 150 q-6 40 12 70" stroke="#b9a38c" stroke-width="2" fill="none"/>
      <ellipse cx="78" cy="118" rx="30" ry="36" fill="#e8574a"/>
      <path d="M128 168 q4 40 -10 64" stroke="#b9a38c" stroke-width="2" fill="none"/>
      <ellipse cx="128" cy="138" rx="26" ry="32" fill="#8fb4e3"/>
      <path d="M400 150 q-8 40 6 70" stroke="#b9a38c" stroke-width="2" fill="none"/>
      <ellipse cx="400" cy="116" rx="30" ry="36" fill="#f9b934"/>
    </g>
    <g transform="translate(240 0)">
      <ellipse cx="0" cy="318" rx="150" ry="16" fill="#e3cdb6"/>
      <rect x="-120" y="238" width="240" height="76" rx="10" fill="#c9845a"/>
      <rect x="-96" y="182" width="192" height="62" rx="10" fill="#f2c3c9"/>
      <path d="M-96 196 q16 14 32 0 t32 0 t32 0 t32 0 t32 0 t32 0" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M-120 252 q20 14 40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="#f6e3d6" stroke-width="8" fill="none" stroke-linecap="round"/>
      <text x="-26" y="176" text-anchor="middle" ${sans} font-weight="700" font-size="70" fill="#8fb4e3" stroke="#6d93c4" stroke-width="2">3</text>
      <text x="26" y="176" text-anchor="middle" ${sans} font-weight="700" font-size="70" fill="#8fb4e3" stroke="#6d93c4" stroke-width="2">1</text>
      <path d="M-26 108 q-8 -12 0 -24 q8 12 0 24 Z M26 108 q-8 -12 0 -24 q8 12 0 24 Z" fill="#f9b934"/>
      <line x1="-26" y1="110" x2="-26" y2="122" stroke="#3a2820" stroke-width="2"/>
      <line x1="26" y1="110" x2="26" y2="122" stroke="#3a2820" stroke-width="2"/>
    </g>`,

  "pregunta-dedicas": `
    <rect width="480" height="360" fill="#eef2e6"/>
    <rect x="198" y="34" width="256" height="170" rx="8" fill="#8a5a3c"/>
    <rect x="208" y="44" width="236" height="150" rx="4" fill="#2f5b46"/>
    <text x="326" y="98" text-anchor="middle" ${serif} font-size="32" fill="#f4f1e8">¡Hola!</text>
    <text x="326" y="148" text-anchor="middle" ${serif} font-size="26" fill="#f4f1e8">a · e · i · o · u</text>
    <rect x="300" y="190" width="40" height="8" rx="2" fill="#f4f1e8"/>
    ${paula(130, 196, 0.95, { arm: "wave" })}
    <g transform="translate(330 262)">
      <rect x="0" y="62" width="120" height="22" rx="3" fill="#c0533b"/>
      <rect x="10" y="40" width="104" height="22" rx="3" fill="#8fb4e3"/>
      <rect x="4" y="18" width="112" height="22" rx="3" fill="#f9b934"/>
      <rect x="16" y="-2" width="92" height="20" rx="3" fill="#6aa04f"/>
      <line x1="10" y1="73" x2="110" y2="73" stroke="#fff" stroke-width="2" opacity=".6"/>
      <line x1="20" y1="51" x2="104" y2="51" stroke="#fff" stroke-width="2" opacity=".6"/>
    </g>`,

  "pregunta-dondeeres": `
    <rect width="480" height="360" fill="#e7f1f7"/>
    <circle cx="210" cy="180" r="126" fill="#7fb8de"/>
    <path d="M170 70 C200 60 250 66 262 92 C276 118 248 130 236 152 C226 172 240 196 226 214 C210 232 184 224 178 200 C172 176 150 172 136 156 C120 138 136 100 170 70 Z" fill="#8cc271"/>
    <path d="M100 196 C120 190 140 204 146 226 C152 252 132 276 112 268 C94 260 86 222 100 196 Z" fill="#8cc271"/>
    <path d="M270 200 C292 192 316 206 312 232 C306 260 282 270 268 250 C256 232 256 208 270 200 Z" fill="#8cc271"/>
    <circle cx="210" cy="180" r="126" fill="none" stroke="#5c97c0" stroke-width="5"/>
    <path d="M90 180 h240 M210 54 v252" stroke="#fff" stroke-width="2" opacity=".35"/>
    ${pin(214, 128, 1.1)}
    <g transform="translate(350 196) rotate(-8)">
      <rect width="96" height="128" rx="8" fill="#7a2f3a"/>
      <circle cx="48" cy="52" r="20" fill="none" stroke="#e8c46a" stroke-width="3"/>
      <path d="M28 52 h40 M48 32 v40" stroke="#e8c46a" stroke-width="2"/>
      <rect x="22" y="90" width="52" height="6" rx="3" fill="#e8c46a"/>
    </g>`,

  "pregunta-vives": `
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe8f6"/><stop offset="1" stop-color="#f2f7f0"/></linearGradient></defs>
    <rect width="480" height="360" fill="url(#g)"/>
    <g fill="#fff"><ellipse cx="80" cy="60" rx="38" ry="14"/><ellipse cx="380" cy="48" rx="32" ry="12"/></g>
    <rect y="290" width="480" height="70" fill="#b7d79a"/>
    <rect y="300" width="480" height="20" fill="#d9cbb8"/>
    ${house(30, 214, 96, "#f2d6b3", "#b5523b", "#cfe8f6")}
    ${house(186, 188, 112, "#fff1dc", "#c0533b", "#cfe8f6")}
    ${house(354, 218, 92, "#e6d8c8", "#8a5a3c", "#cfe8f6")}
    ${pin(242, 132, 1.5)}`,
};
