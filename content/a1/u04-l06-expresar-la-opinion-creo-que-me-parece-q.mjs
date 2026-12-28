// A1 · Unidad 4 (Cada día lo mismo, pero diferente) · Lección 6: Expresar la opinión: creo que…, me parece que… — Decir qué piensas.
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

const ALT = {
  "opinion-bonito": "Una casa con flores y sol", "opinion-feo": "Una casa gris y rota, sin sol", "opinion-interesante": "Martin lee y está muy contento", "opinion-aburrido": "Paula lee y está muy cansada",
  "opinion-facil": "Una pizarra: 2 + 2 = 4", "opinion-dificil": "Una pizarra con muchos números y letras",
  "cosa-queso": "Un queso amarillo", "comida-churros": "Churros", "cosa-playa": "Mar, arena y sol", "cosa-museo": "Un museo",
  "persona-yo-q": "Paula habla. La luz está en Paula", "persona-tu-q": "Paula habla con Martin. La luz está en Martin", "persona-el-q": "Paula habla con Chica. La luz está en Martin, lejos",
};
const pic = (name, o) => img(name, ALT[name], o);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (name, back) => card({ img: `opinion-${name}`, alt: ALT[`opinion-${name}`], label: "¿Cómo es?" }, back, { color: "amber" });

// Framed questions side by side; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, head, answers, show]) => group([...head, ...show.map((i) => [word(answers[i], { id: `${key}-${i}` })])])),
  list.map(([key, , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];

export default {
  lesson: "3f979009-aab9-44fa-b342-fc0b91a094df",
  pages: [
    {
      key: "creo-que",
      title: "Mi opinión",
      description: "",
      slide: true,
      vocab: [["la opinión", "opinia, părerea", "opinion"], ["Creo que…", "Cred că…", "I think that…"], ["Me parece que…", "Mi se pare că…", "It seems to me that…"], ["interesante", "interesant / interesantă", "interesting"]],
      rows: [[
        group([[img("opinion-creo", "Paula dice: «Creo que…»")], ["**Creo que** el museo es interesante."]]),
        group([[img("opinion-parece", "Martin dice: «Me parece que…»")], ["**Me parece que** el museo es interesante."]]),
      ]],
    },
    {
      key: "como-es",
      title: "¿Cómo es?",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [["bonito / bonita", "frumos / frumoasă", "pretty, nice"], ["feo / fea", "urât / urâtă", "ugly"], ["interesante", "interesant / interesantă", "interesting"], ["aburrido / aburrida", "plictisitor / plictisitoare", "boring"], ["fácil", "ușor / ușoară", "easy"], ["difícil", "greu / grea, dificil / dificilă", "difficult"]],
      rows: [
        [flip("bonito", "bonito / bonita"), flip("interesante", "interesante"), flip("facil", "fácil")],
        [flip("feo", "feo / fea"), flip("aburrido", "aburrido / aburrida"), flip("dificil", "difícil")],
      ],
    },
    {
      key: "contrarios",
      title: "Los contrarios",
      description: "Une cada palabra con su contrario.",
      vocab: [["el contrario", "contrariul, opusul", "opposite"], ["caro / cara", "scump / scumpă", "expensive"], ["barato / barata", "ieftin / ieftină", "cheap"], ["grande", "mare", "big"], ["pequeño / pequeña", "mic / mică", "small"]],
      rows: [
        [slate("bonito"), word("pequeño", { size: "LARGE" })], [slate("interesante"), word("barato", { size: "LARGE" })], [slate("fácil"), word("feo", { size: "LARGE" })], [slate("caro"), word("aburrido", { size: "LARGE" })], [slate("grande"), word("difícil", { size: "LARGE" })],
        [match({ pairs: [["bonito", "feo"], ["interesante", "aburrido"], ["fácil", "difícil"], ["caro", "barato"], ["grande", "pequeño"]], explanation: "¡Muy bien! 200 euros es caro; 5 euros es barato." })],
      ],
    },
    {
      key: "que-crees",
      title: "¿Qué crees?",
      description: "Mira y elige.",
      vocab: [["¿Qué crees?", "Ce crezi?", "What do you think?"]],
      rows: [
        ...askRow([
          ["q1", [[pic("opinion-feo")], ["Creo que la casa es…"]], ["fea", "bonita", "fácil"], [1, 0, 2], "La casa está rota y gris: es fea."],
          ["q2", [[pic("opinion-interesante")], ["Martin cree que el libro es…"]], ["interesante", "aburrido", "caro"], [2, 1, 0], "Martin está muy contento: el libro es interesante."],
          ["q3", [[pic("opinion-aburrido")], ["Paula cree que el libro es…"]], ["aburrido", "bonito", "interesante"], [0, 2, 1], "Paula está cansada: el libro es aburrido."],
        ]),
      ],
    },
    {
      key: "creo-crees-cree",
      title: "Yo creo, tú crees",
      description: "",
      slide: true,
      vocab: [["creer: creo / crees / cree", "a crede: cred / crezi / crede", "to believe, to think"], ["me parece", "mi se pare", "it seems to me"], ["te parece", "ți se pare", "it seems to you"], ["le parece", "i se pare", "it seems to him / her"]],
      rows: [[
        group([[pic("persona-yo-q")], ["### yo\n**creo** que…\n**me** parece que…"]]),
        group([[pic("persona-tu-q")], ["### tú\n**crees** que…\n**te** parece que…"]]),
        group([[pic("persona-el-q")], ["### él, ella\n**cree** que…\n**le** parece que…"]]),
      ]],
    },
    {
      key: "la-palabra-opinion",
      title: "¿Yo, tú o Martin?",
      description: "Arrastra la palabra que falta.",
      rows: [
        [box("Yo ___ que es caro."), box("Tú ___ que es fácil."), box("Martin ___ que es bonito.")],
        [box("A mí ___ parece feo."), box("A ti ___ parece barato."), box("A Martin ___ parece difícil.")],
        [group([["cree", "me", "crees"].map((w) => word(w)), ["le", "creo", "te"].map((w) => word(w))])],
        [drag({
          items: ["cree", "me", "crees", "le", "creo", "te"],
          targets: [["Yo ___ que es caro.", "creo"], ["Tú ___ que es fácil.", "crees"], ["Martin ___ que es bonito.", "cree"], ["A mí ___ parece feo.", "me"], ["A ti ___ parece barato.", "te"], ["A Martin ___ parece difícil.", "le"]],
          explanation: "Me, te, le: como en «me gusta, te gusta, le gusta». ¡Muy bien!",
        })],
      ],
      vocab: [["a mí", "mie", "to me"], ["a ti", "ție", "to you"]],
    },
    {
      key: "opinion-o-no",
      title: "¿Es una opinión?",
      description: "Pon cada frase en su grupo.",
      vocab: [["la información", "informația", "information"]],
      rows: [
        [group([["### Opinión\nMe gusta, no me gusta…"]], { id: "g-op" }), group([["### Información\nEs así para todos."]], { id: "g-info" })],
        [word("Me parece bonito."), word("Madrid está en España."), word("Creo que es caro.")],
        [word("El tren sale a las diez."), word("Creo que el libro es aburrido.")],
        [word("Me parece que es fácil."), word("El hotel tiene 20 habitaciones."), word("Son las tres.")],
        [classify({ categories: [["g-op", "Me parece bonito.", "Creo que es caro.", "Creo que el libro es aburrido.", "Me parece que es fácil."], ["g-info", "Madrid está en España.", "El tren sale a las diez.", "El hotel tiene 20 habitaciones.", "Son las tres."]], explanation: "«Creo que…» y «me parece…» dicen mi opinión." })],
      ],
    },
    {
      key: "de-acuerdo",
      title: "¿Estás de acuerdo?",
      description: "",
      slide: true,
      vocab: [["Estoy de acuerdo", "Sunt de acord", "I agree"], ["No estoy de acuerdo", "Nu sunt de acord", "I don't agree"], ["¿Estás de acuerdo?", "Ești de acord?", "Do you agree?"]],
      rows: [[
        group([[img("opinion-acuerdo", "Paula: «Es bonito». Martin: «Estoy de acuerdo»")], ["### Sí 👍\n**Estoy** de acuerdo."]]),
        group([[img("opinion-no-acuerdo", "Paula: «Es bonito». Martin: «No estoy de acuerdo»")], ["### No 👎\n**No estoy** de acuerdo."]]),
      ]],
    },
    {
      key: "si-o-no",
      title: "¿Está de acuerdo?",
      description: "Lee y elige.",
      rows: [
        ...askRow([
          ["a1", [[pic("cosa-queso")], ["**Martin:** Creo que el queso es muy bueno.\n**Paula:** No me gusta."]], ["Paula no está de acuerdo.", "Paula está de acuerdo."], [1, 0], "A Paula no le gusta el queso: no está de acuerdo."],
          ["a2", [[pic("comida-churros")], ["**Paula:** Creo que los churros son muy buenos.\n**Martin:** Sí, me gustan mucho."]], ["Martin está de acuerdo.", "Martin no está de acuerdo."], [0, 1], "Martin dice «sí»: está de acuerdo."],
          ["a3", [[pic("cosa-playa")], ["**Paula:** Me parece que la playa es bonita.\n**Martin:** No, es aburrida."]], ["Martin no está de acuerdo.", "Martin está de acuerdo."], [1, 0], "Paula: bonita. Martin: aburrida. No está de acuerdo."],
        ]),
      ],
    },
    {
      key: "porque",
      title: "¿Por qué? Porque…",
      description: "Une la opinión con su «porque».",
      vocab: [["¿Por qué?", "De ce?", "Why?"], ["porque", "pentru că", "because"], ["estudio", "studiez", "I study"]],
      rows: [
        ...[
          ["Creo que el hotel es caro", "porque trabaja mucho."],
          ["Creo que Martin está cansado", "porque estudio todos los días."],
          ["Me parece que el español es fácil", "porque cuesta 200 euros."],
          ["Me parece que Paula no come queso", "porque tiene fotos bonitas."],
          ["Creo que el museo es interesante", "porque no le gusta."],
        ].map(([a, b]) => [slate(a), word(b, { size: "LARGE" })]),
        [match({
          pairs: [["Creo que el hotel es caro", "porque cuesta 200 euros."], ["Creo que Martin está cansado", "porque trabaja mucho."], ["Me parece que el español es fácil", "porque estudio todos los días."], ["Me parece que Paula no come queso", "porque no le gusta."], ["Creo que el museo es interesante", "porque tiene fotos bonitas."]],
          explanation: "¡Genial! La pregunta: «¿Por qué?», dos palabras. La respuesta: «porque», una palabra.",
        })],
      ],
    },
    {
      key: "en-el-hotel",
      title: "En el hotel",
      description: "Pon las frases en orden.",
      vocab: [["¿Qué te parece…?", "Ce părere ai despre…?", "What do you think of…?"]],
      rows: [
        [img("cosa-hotel", "Un hotel")],
        [slate("Me parece bonito, pero caro.")], [slate("¿Qué te parece el hotel, Martin?")], [slate("¿Caro? ¡Cuesta 50 euros!")], [slate("¡Ah! ¿50? Perfecto, es barato.")],
        [sort({ items: ["¿Qué te parece el hotel, Martin?", "Me parece bonito, pero caro.", "¿Caro? ¡Cuesta 50 euros!", "¡Ah! ¿50? Perfecto, es barato."], explanation: "¡Muy bien! ¿Qué te parece…? → Me parece…" })],
      ],
    },
    {
      key: "escribe-opinion",
      title: "Escribe la palabra",
      description: "Escribe lo que falta.",
      rows: [
        [box("Yo c _ _ _ que es bonito."), box("Creo q _ _ es caro."), box("Me p _ _ _ _ _ interesante.")],
        [box("¿Estás de a _ _ _ _ _ _?"), box("Tú c _ _ _ _ que es fácil."), box("Es caro p _ _ _ _ _ cuesta 200 euros.")],
        [blanks({ blanks: [["Yo c _ _ _ que es bonito.", "creo"], ["Creo q _ _ es caro.", "que"], ["Me p _ _ _ _ _ interesante.", "parece"], ["¿Estás de a _ _ _ _ _ _?", "acuerdo"], ["Tú c _ _ _ _ que es fácil.", "crees"], ["Es caro p _ _ _ _ _ cuesta 200 euros.", "porque"]], explanation: "¡Perfecto! Ya sabes decir tu opinión en español." })],
      ],
    },
    {
      key: "que-esta-mal-opinion",
      title: "¿Qué está mal?",
      description: "",
      rows: [
        [findErrors({
          prompt: "Toca las tres frases que están mal.",
          items: ["Creo que la casa es bonita.", "Creo el hotel es caro.", "Me parece que es fácil.", "Yo parece que es aburrido.", "Soy de acuerdo.", "Martin cree que es interesante."],
          errors: { "Creo el hotel es caro.": "Creo que el hotel es caro.", "Yo parece que es aburrido.": "Me parece que es aburrido.", "Soy de acuerdo.": "Estoy de acuerdo." },
          explanation: "Creo que…, me parece que… y estoy de acuerdo.",
        })],
        [slate("Creo que la casa es bonita.")], [slate("Creo el hotel es caro.")], [slate("Me parece que es fácil.")], [slate("Yo parece que es aburrido.")], [slate("Soy de acuerdo.")], [slate("Martin cree que es interesante.")],
      ],
    },
  ],
};
