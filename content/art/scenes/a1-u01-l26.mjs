// A1 · La familia real española (a1.1.9). Simple drawn figures, no likeness intended. realeza-arbol = family tree with names;
// realeza-<name> = one person, no words (juan-carlos, reina-sofia, felipe, letizia, leonor, infanta-sofia);
// realeza-<rey|reina|princesa>, realeza-<corona|palacio|trono> = the words of the lesson, no text; realeza-foto = Paula, Martin and a photo.
import { paula, martin, person, sans, sunRays } from "../kit.mjs";

const R = (x, y, w, h, f, r = 0, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${more}/>`;
const P = (d, f, more = "") => `<path d="${d}" fill="${f}" ${more}/>`;
const crown = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${P("M-50 30 L-62 -28 L-30 0 L0 -44 L30 0 L62 -28 L50 30 Z", "#f6c52e", 'stroke="#c9932a" stroke-width="5" stroke-linejoin="round"')}${R(-52, 26, 104, 20, "#e0a42a", 5)}<g fill="#d8302b"><circle cx="0" cy="-46" r="8"/><circle cx="0" cy="36" r="7"/></g><g fill="#3b78c2"><circle cx="-62" cy="-30" r="7"/><circle cx="62" cy="-30" r="7"/><circle cx="-30" cy="36" r="6"/><circle cx="30" cy="36" r="6"/></g></g>`;
const WHO = {
  "juan-carlos": ["Juan Carlos", 164, 52, { hair: "#d9d6d1", style: "bald", shirt: "#46566b", old: true }, "#e6ebf1"],
  "reina-sofia": ["Sofía", 316, 52, { hair: "#b9a58c", style: "bob", shirt: "#8a6bb0", old: true }, "#efe8f6"],
  felipe: ["Felipe", 164, 172, { hair: "#8d857c", style: "short", beard: true, shirt: "#2f4a78" }, "#e1eaf6"],
  letizia: ["Letizia", 316, 172, { hair: "#5a3a28", style: "long", shirt: "#d8302b" }, "#fbe4e1"],
  leonor: ["Leonor", 164, 290, { hair: "#e0b866", style: "long", shirt: "#4f9fd0" }, "#e0f0f8"],
  "infanta-sofia": ["Sofía", 316, 290, { hair: "#a87a48", style: "ponytail", shirt: "#4fa56a" }, "#e4f3e6"],
};
const bg = (c) => `${R(0, 0, 480, 360, c)}<circle cx="240" cy="186" r="158" fill="#fff" opacity=".55"/>`;
const one = (key) => bg(WHO[key][4]) + person(240, 168, 1.45, WHO[key][3]);
const member = (key) => { const [name, x, y, look, c] = WHO[key], id = `t-${key}`; return `<clipPath id="${id}"><circle cx="${x}" cy="${y}" r="40"/></clipPath><circle cx="${x}" cy="${y}" r="43" fill="#c9932a"/><circle cx="${x}" cy="${y}" r="40" fill="${c}"/><g clip-path="url(#${id})">${person(x, y, 0.42, look)}</g>
  ${R(x - name.length * 5.6 - 9, y + 29, name.length * 11.2 + 18, 25, "#fff", 12, 'stroke="#c9932a" stroke-width="2"')}<text x="${x}" y="${y + 47.5}" text-anchor="middle" ${sans} font-weight="700" font-size="18" fill="#5a3a16">${name}</text>`; };
const royal = (key, s = 0.86) => bg(WHO[key][4]) + person(240, 198, 1.25, WHO[key][3]) + crown(240, 82, s);

export default {
  "realeza-arbol": `${R(0, 0, 480, 360, "#fbf5e6")}<g stroke="#c9932a" stroke-width="5" fill="none"><path d="M164 52 H316 M240 52 V112 H164 V172 M164 172 H316 M240 172 V230 M164 290 V230 H316 V290"/></g>${Object.keys(WHO).map(member).join("")}`,
  ...Object.fromEntries(Object.keys(WHO).map((k) => [`realeza-${k}`, one(k)])),
  "realeza-rey": royal("felipe"), "realeza-reina": royal("letizia"), "realeza-princesa": royal("leonor", 0.55),
  "realeza-corona": `${bg("#f3e3f0")}${crown(240, 186, 2.1)}`,
  "realeza-palacio": `${R(0, 0, 480, 360, "#cfe8f6")}${sunRays(56, 56, 32, 44, 10, "#f7c64a", 5)}<circle cx="56" cy="56" r="25" fill="#f9b934"/>${R(0, 286, 480, 74, "#dccfb4")}${R(30, 134, 420, 156, "#f0e8d8")}${R(22, 120, 436, 18, "#d8ccb4", 3)}${R(180, 100, 120, 190, "#f7f1e4")}${P("M172 102 L240 66 L308 102 Z", "#d8ccb4")}
    ${[48, 88, 128, 324, 364, 404].map((x) => `${R(x, 154, 24, 40, "#7f9db5", 2)}${R(x, 222, 24, 40, "#7f9db5", 2)}`).join("")}${[192, 228, 264].map((x) => R(x, 150, 20, 40, "#7f9db5", 2)).join("")}${P("M218 290 V238 Q240 214 262 238 V290 Z", "#7a5236")}<path d="M240 66 V22" stroke="#8b959f" stroke-width="4"/>${R(240, 22, 48, 8, "#c60b1e")}${R(240, 30, 48, 14, "#ffc400")}${R(240, 44, 48, 8, "#c60b1e")}`,
  "realeza-trono": `${bg("#f6e3d6")}${P("M40 340 H440 L410 306 H70 Z", "#a8323a")}${P("M160 200 V80 Q160 34 240 30 Q320 34 320 80 V200 Z", "#e0a42a")}${P("M178 200 V88 Q180 54 240 50 Q300 54 302 88 V200 Z", "#c9303a")}${crown(240, 34, 0.42)}${R(150, 196, 180, 44, "#c9303a", 10)}${R(134, 158, 34, 20, "#e0a42a", 9)}${R(312, 158, 34, 20, "#e0a42a", 9)}${R(142, 172, 18, 142, "#e0a42a")}${R(320, 172, 18, 142, "#e0a42a")}${R(142, 238, 196, 18, "#e0a42a", 4)}`,
  "realeza-foto": `${R(0, 0, 480, 360, "#f3e2c9")}${paula(80, 200, 0.8)}${martin(400, 200, 0.8)}<g transform="translate(240 130)">${R(-76, -96, 152, 190, "#fff", 6, 'stroke="#c9932a" stroke-width="9"')}<clipPath id="fo"><rect x="-68" y="-88" width="136" height="174"/></clipPath>${R(-68, -88, 136, 174, "#e1eaf6")}<g clip-path="url(#fo)">${person(0, 2, 0.8, WHO.felipe[3])}${crown(0, -66, 0.42)}</g></g>`,
};
