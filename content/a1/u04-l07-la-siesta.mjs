// A1 · Unidad 4 (Cada día lo mismo, pero diferente) · Lección 7: La siesta — La costumbre de descansar después de comer.
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

const ALT = {
  "siesta-paula": "Paula en el sofá con los ojos cerrados. Son las tres de la tarde", "siesta-martin": "Martin en la playa con los ojos cerrados", "siesta-chica": "Chica en el sofá con los ojos cerrados",
  "siesta-calor": "Una calle sin gente, mucho sol y 40 grados", "siesta-corta": "Un reloj: 20 minutos. Paula está muy contenta", "siesta-larga": "Un reloj: 3 horas. Martin está muy cansado",
  "tienda-abierta": "Una tienda de ropa con luz y una mujer en la puerta", "tienda-cerrada": "Una tienda sin luz y sin gente",
  "rutina-comer": "Paula con una paella; son las dos de la tarde", "rutina-cenar": "Paula con una ensalada; son las nueve de la noche", "rutina-desayunar": "Paula con café, pan y zumo por la mañana", "rutina-acostarse": "Paula por la noche; una flecha hacia la cama",
  "persona-yo-q": "Paula habla. La luz está en Paula", "persona-tu-q": "Paula habla con Martin. La luz está en Martin", "persona-ella-q": "Martin habla con Chica. La luz está en Paula, lejos",
};
const pic = (name, o) => img(name, ALT[name], o);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (name, back, label = "¿Qué es?") => card({ img: name, alt: ALT[name], label }, back, { color: "amber" });

// Framed questions side by side; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, head, answers, show]) => group([...head, ...show.map((i) => [word(answers[i], { id: `${key}-${i}` })])])),
  list.map(([key, , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];

export default {
  lesson: "1f3974cd-0e9d-41fd-bbb7-e6b399bc2aa9",
  pages: [
    {
      key: "que-es-la-siesta",
      title: "¿Qué es la siesta?",
      description: "",
      slide: true,
      vocab: [["la siesta", "siesta, somnul de după-amiază", "siesta, afternoon nap"], ["dormir la siesta", "a dormi după-amiaza", "to have a nap"], ["después de comer", "după masa de prânz", "after lunch"]],
      rows: [[pic("siesta-paula"), "### La siesta\nSon las tres de la tarde.\nPaula **duerme la siesta**.\nDuerme 20 minutos, **después de comer**."]],
    },
    {
      key: "palabras-siesta",
      title: "Palabras de la siesta",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [["la siesta corta", "siesta scurtă", "short nap"], ["la siesta larga", "siesta lungă", "long nap"], ["Hace calor", "Este cald", "It is hot"], ["abierto / abierta", "deschis / deschisă", "open"], ["cerrado / cerrada", "închis / închisă", "closed"], ["la tienda", "magazinul", "shop"]],
      rows: [
        [flip("siesta-paula", "la siesta"), flip("siesta-corta", "la siesta corta"), flip("siesta-larga", "la siesta larga")],
        [flip("siesta-calor", "Hace calor"), flip("tienda-abierta", "la tienda abierta"), flip("tienda-cerrada", "la tienda cerrada")],
      ],
    },
    {
      key: "une-siesta",
      title: "Une el dibujo y la palabra",
      description: "Haz clic en un dibujo y después en su palabra.",
      rows: [
        ["tienda-cerrada", "siesta-corta", "siesta-calor"].map((n) => pic(n)),
        ["siesta-larga", "tienda-abierta"].map((n) => pic(n)),
        ["Hace calor", "la siesta larga", "la tienda abierta"].map((w) => word(w)),
        ["la tienda cerrada", "la siesta corta"].map((w) => word(w)),
        [match({ pairs: [["tienda-cerrada", "la tienda cerrada"], ["siesta-corta", "la siesta corta"], ["siesta-calor", "Hace calor"], ["siesta-larga", "la siesta larga"], ["tienda-abierta", "la tienda abierta"]], explanation: "¡Muy bien! 20 minutos: corta. 3 horas: larga." })],
      ],
    },
    {
      key: "duermo",
      title: "Yo duermo",
      description: "",
      slide: true,
      vocab: [["dormir", "a dormi", "to sleep"], ["yo duermo", "eu dorm", "I sleep"], ["tú duermes", "tu dormi", "you sleep"], ["él / ella duerme", "el / ea doarme", "he / she sleeps"]],
      rows: [[
        group([[pic("persona-yo-q")], ["### yo\nd**ue**rmo"]]),
        group([[pic("persona-tu-q")], ["### tú\nd**ue**rmes"]]),
        group([[pic("persona-ella-q")], ["### él, ella\nd**ue**rme"]]),
      ]],
    },
    {
      key: "quien-duerme",
      title: "¿Quién duerme?",
      description: "Arrastra la palabra que falta.",
      rows: [
        [
          group([[pic("siesta-paula")], [box("Paula: «Yo ___ en el sofá.»")]]),
          group([[pic("siesta-martin")], [box("Martin ___ en la playa.")]]),
          group([[pic("persona-tu-q")], [box("¿Tú ___ la siesta?")]]),
        ],
        [group([[word("duermes"), word("duermo"), word("dormir"), word("duerme")]])],
        [drag({ items: ["duermes", "duermo", "dormir", "duerme"], targets: [["Paula: «Yo ___ en el sofá.»", "duermo"], ["Martin ___ en la playa.", "duerme"], ["¿Tú ___ la siesta?", "duermes"]], explanation: "Yo duermo, tú duermes, Martin duerme. ¡Genial!" })],
      ],
    },
    {
      key: "donde-duermen",
      title: "Mira y elige",
      description: "Mira los dibujos y elige.",
      vocab: [["el sofá", "canapeaua", "sofa"]],
      rows: [
        ...askRow([
          ["d1", [[pic("siesta-chica")], ["¿Dónde duerme Chica?"]], ["en el sofá", "en la cama", "en la playa"], [1, 0, 2], "Chica duerme en el sofá. ¡Los gatos duermen mucho!"],
          ["d2", [[pic("siesta-martin")], ["¿Dónde duerme Martin?"]], ["en la playa", "en casa", "en el hotel"], [2, 1, 0], "Hay sol y mar: Martin duerme en la playa."],
          ["d3", [[pic("siesta-paula")], ["¿A qué hora duerme Paula?"]], ["a las tres de la tarde", "a las tres de la noche", "a las nueve"], [1, 2, 0], "Mira el reloj y la ventana: son las tres de la tarde."],
        ]),
      ],
    },
    {
      key: "el-dia-con-siesta",
      title: "Un día con siesta",
      description: "Pon los dibujos en orden, de la mañana a la noche.",
      rows: [
        ["rutina-cenar", "siesta-paula", "rutina-desayunar"].map((n) => pic(n)),
        ["rutina-acostarse", "rutina-comer"].map((n) => pic(n)),
        [sort({ items: ["rutina-desayunar", "rutina-comer", "siesta-paula", "rutina-cenar", "rutina-acostarse"], explanation: "La siesta es después de comer y antes de cenar." })],
      ],
      vocab: [["antes de", "înainte de", "before"]],
    },
    {
      key: "en-el-pueblo",
      title: "En el pueblo",
      description: "Lee y elige.",
      vocab: [["el pueblo", "satul, orășelul", "village, small town"], ["muchas tiendas", "multe magazine", "many shops"], ["cierran", "se închid", "they close"], ["el verano", "vara", "summer"], ["la calle", "strada", "street"]],
      rows: [
        [pic("siesta-calor"), "### Son las tres\nEs verano y **hace calor**.\nEn el pueblo, muchas tiendas **cierran de dos a cinco**.\nNo hay gente en la calle."],
        ...askRow([
          ["t1", [["### Son las tres. ¿Cómo está la tienda?"]], ["cerrada", "abierta"], [1, 0], "De dos a cinco, la tienda está cerrada."],
          ["t2", [["### ¿A qué hora abre la tienda por la tarde?"]], ["a las cinco", "a las tres"], [1, 0], "Cierra de dos a cinco: abre a las cinco."],
          ["t3", [["### ¿Por qué no hay gente en la calle?"]], ["porque hace calor", "porque es de noche"], [0, 1], "Son las tres, es verano y hace mucho calor."],
        ]),
      ],
    },
    {
      key: "buena-siesta",
      title: "¿Buena o mala siesta?",
      description: "Pon cada idea en su grupo.",
      vocab: [["bueno / buena", "bun / bună", "good"], ["malo / mala", "rău / rea", "bad"], ["el teléfono", "telefonul", "phone"]],
      rows: [
        [group([["### Buena siesta"], [pic("siesta-corta")]], { id: "g-buena" }), group([["### Mala siesta"], [pic("siesta-larga")]], { id: "g-mala" })],
        ["20 minutos", "3 horas", "después de comer"].map((w) => word(w)),
        ["a las ocho de la tarde", "sin teléfono", "con mucho café"].map((w) => word(w)),
        [classify({ categories: [["g-buena", "20 minutos", "después de comer", "sin teléfono"], ["g-mala", "3 horas", "a las ocho de la tarde", "con mucho café"]], explanation: "La siesta corta es buena. ¡Con la siesta larga, no duermes por la noche!" })],
      ],
    },
    {
      key: "todos-duermen",
      title: "¿Todos duermen la siesta?",
      description: "Lee y elige.",
      vocab: [["todos", "toți", "everybody, all"], ["los españoles", "spaniolii", "Spanish people"], ["Es verdad", "Este adevărat", "It is true"], ["No es verdad", "Nu este adevărat", "It is not true"], ["las vacaciones", "vacanța", "holidays"]],
      rows: [
        [group([["Muchos españoles **no** duermen la siesta: a las tres o a las cuatro, trabajan.\nPero en vacaciones o el domingo… ¡**a veces** sí!"]])],
        ...askRow([
          ["v1", [["### Todos los españoles duermen la siesta."]], ["No es verdad.", "Es verdad."], [1, 0], "Muchos españoles no duermen la siesta."],
          ["v2", [["### A las cuatro, muchos españoles trabajan."]], ["Es verdad.", "No es verdad."], [0, 1], "Sí: por la tarde, muchos trabajan."],
          ["v3", [["### En vacaciones, a veces duermen la siesta."]], ["Es verdad.", "No es verdad."], [1, 0], "En vacaciones hay más tiempo para la siesta."],
        ]),
      ],
    },
    {
      key: "escribe-siesta",
      title: "Escribe la palabra",
      description: "Mira el dibujo y escribe lo que falta.",
      rows: [
        [["siesta-chica", "Chica duerme la s _ _ _ _ _."], ["siesta-calor", "Hace c _ _ _ _."], ["siesta-martin", "Martin d _ _ _ _ _."]].map(([k, l]) => group([[pic(k)], [box(l, { id: `w-${k}` })]])),
        [["tienda-cerrada", "La tienda está c _ _ _ _ _ _."], ["tienda-abierta", "La tienda está a _ _ _ _ _ _."], ["siesta-corta", "20 minutos: la siesta es c _ _ _ _."]].map(([k, l]) => group([[pic(k)], [box(l, { id: `w-${k}` })]])),
        [blanks({ blanks: [["w-siesta-chica", "siesta"], ["w-siesta-calor", "calor"], ["w-siesta-martin", "duerme"], ["w-tienda-cerrada", "cerrada"], ["w-tienda-abierta", "abierta"], ["w-siesta-corta", "corta"]], explanation: "¡Perfecto! La tienda, la siesta: abierta, cerrada, corta, con -a." })],
      ],
    },
    {
      key: "que-esta-mal-siesta",
      title: "¿Qué está mal?",
      description: "",
      rows: [
        [pic("siesta-paula"), pic("siesta-martin"), pic("tienda-cerrada")],
        [findErrors({
          prompt: "Toca las tres frases que están mal.",
          items: ["Yo dormo la siesta.", "La siesta es por la tarde.", "Martin duermes en la playa.", "Chica duerme en el sofá.", "La siesta es antes de desayunar."],
          errors: { "Yo dormo la siesta.": "Yo duermo la siesta.", "Martin duermes en la playa.": "Martin duerme en la playa.", "La siesta es antes de desayunar.": "La siesta es después de comer." },
          explanation: "Yo duermo, Martin duerme, y la siesta es después de comer.",
        })],
        [slate("Yo dormo la siesta.")], [slate("La siesta es por la tarde.")], [slate("Martin duermes en la playa.")], [slate("Chica duerme en el sofá.")], [slate("La siesta es antes de desayunar.")],
      ],
    },
  ],
};
