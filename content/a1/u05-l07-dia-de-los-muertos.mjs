// A1 · Unidad 5 (De compras juntos) · Lección 7: Día de los muertos — La fiesta de los muertos y sus tradiciones.
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

// The alt text describes the picture without the word (it is the answer).
const ALT = {
  "muertos-altar": "Una mesa de colores con dos fotos, cuatro velas, dos calaveras, pan y flores naranjas", "muertos-calavera": "Una cabeza blanca de azúcar con flores de colores", "muertos-flor": "Una planta naranja muy grande",
  "muertos-vela": "Una cosa blanca con fuego", "muertos-pan": "Comida redonda con azúcar", "muertos-papel": "Adornos de colores con caras", "muertos-foto": "La abuela en un marco",
  "muertos-catrina": "Una mujer esqueleto con un sombrero grande", "muertos-cementerio": "Un lugar con cruces, flores y luces, por la noche",
  "ropa-banador": "Ropa para nadar", "marca-coche": "Una cosa roja con cuatro ruedas", "ocio-musica": "Una persona con música",
};
const pic = (name) => img(name, ALT[name]);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (name, back, label = "¿Qué es?") => card({ img: name, alt: ALT[name], label }, back, { color: "blue" });

// Framed questions side by side; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, head, answers, show]) => group([...head, ...show.map((i) => [word(answers[i], { id: `${key}-${i}` })])])),
  list.map(([key, , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];
const PERSONA = {
  "persona-yo-q": "Paula habla. La luz está en Paula", "persona-tu-q": "Paula habla con Martin. La luz está en Martin", "persona-ella-q": "Martin habla con Chica. La luz está en Paula, lejos",
  "persona-el-q": "Paula habla con Chica. La luz está en Martin, lejos", "persona-nosotros-q": "Paula habla. La luz está en Paula y Martin", "persona-ellos-q": "Paula habla con Chica. La luz está en Martin y una amiga, lejos",
};
const who = (p) => img(`persona-${p}-q`, PERSONA[`persona-${p}-q`]);

export default {
  lesson: "ef60e735-2a85-4087-946c-def426ba598c",
  pages: [
    {
      key: "la-fiesta",
      title: "Una fiesta de México",
      description: "",
      vocab: [["el Día de los Muertos", "Ziua Morților", "the Day of the Dead"], ["la fiesta", "sărbătoarea", "the celebration"], ["noviembre", "noiembrie", "November"], ["recuerda a", "își amintește de", "remembers"], ["la flor / las flores", "floarea / florile", "the flower / the flowers"], ["triste", "trist / tristă", "sad"]],
      rows: [
        [
          pic("muertos-altar"),
          "## Día de los Muertos\nEs el **1 y el 2 de noviembre**.\nLa familia recuerda a los abuelos.\nNo es una fiesta triste: ¡hay flores, música y comida!",
        ],
      ],
    },
    {
      key: "palabras",
      title: "¿Qué hay en la fiesta?",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [
        ["el altar", "altarul", "the altar"], ["la calavera", "craniul", "the skull"], ["la flor", "floarea", "the flower"], ["la vela", "lumânarea", "the candle"],
        ["el pan de muerto", "pâinea morților (dulce)", "bread of the dead (sweet)"], ["el papel picado", "hârtia decupată", "cut-paper bunting"], ["la foto", "fotografia", "the photo"], ["la Catrina", "Catrina (scheletul elegant)", "Catrina (the elegant skeleton)"],
      ],
      rows: [
        [flip("muertos-altar", "el altar"), flip("muertos-calavera", "la calavera"), flip("muertos-flor", "la flor"), flip("muertos-vela", "la vela")],
        [flip("muertos-pan", "el pan de muerto"), flip("muertos-papel", "el papel picado"), flip("muertos-foto", "la foto"), flip("muertos-catrina", "la Catrina", "¿Quién es?")],
      ],
    },
    {
      key: "une",
      title: "Une el dibujo y la palabra",
      description: "Haz clic en un dibujo y después en su palabra.",
      rows: [
        ["vela", "catrina", "pan", "calavera"].map((x) => pic(`muertos-${x}`)),
        ["papel", "flor", "altar", "foto"].map((x) => pic(`muertos-${x}`)),
        ["la calavera", "el altar", "la vela", "el papel picado"].map((w) => word(w)),
        ["la foto", "la Catrina", "la flor", "el pan de muerto"].map((w) => word(w)),
        [
          match({
            pairs: [
              ["muertos-vela", "la vela"], ["muertos-catrina", "la Catrina"], ["muertos-pan", "el pan de muerto"], ["muertos-calavera", "la calavera"],
              ["muertos-papel", "el papel picado"], ["muertos-flor", "la flor"], ["muertos-altar", "el altar"], ["muertos-foto", "la foto"],
            ],
            explanation: "¡Muy bien! La Catrina lleva sombrero; la calavera es de azúcar.",
          }),
        ],
      ],
      vocab: [["el sombrero", "pălăria", "the hat"], ["el azúcar", "zahărul", "sugar"]],
    },
    {
      key: "cuantas-hay",
      title: "Mira el altar",
      description: "¿Cuántas hay? Escribe el número.",
      rows: [
        [
          pic("muertos-altar"),
          group([[box("Hay ___ fotos.")], [box("Hay ___ velas.")], [box("Hay ___ calaveras.")]]),
        ],
        [
          blanks({
            blanks: [["Hay ___ fotos.", "2", "dos"], ["Hay ___ velas.", "4", "cuatro"], ["Hay ___ calaveras.", "2", "dos"]],
            explanation: "¡Perfecto! Dos fotos: la abuela y el abuelo. Y cuatro velas.",
          }),
        ],
      ],
    },
    {
      key: "en-el-altar",
      title: "¿Está en el altar?",
      description: "Arrastra cada dibujo a su grupo.",
      rows: [
        [group([["### En el altar: sí"]], { id: "g-si" }), group([["### En el altar: no"]], { id: "g-no" })],
        [pic("muertos-vela"), pic("ropa-banador"), pic("muertos-pan")],
        [pic("muertos-foto"), pic("muertos-flor"), pic("marca-coche")],
        [
          classify({
            categories: [["g-si", "muertos-vela", "muertos-pan", "muertos-foto", "muertos-flor"], ["g-no", "ropa-banador", "marca-coche"]],
            explanation: "¡Genial! En el altar hay velas, pan, fotos y flores. ¡El bañador es para la playa!",
          }),
        ],
      ],
    },
    {
      key: "mexico-y-espana",
      title: "México y España",
      description: "",
      slide: true,
      vocab: [["el Día de Todos los Santos", "Ziua Tuturor Sfinților", "All Saints' Day"], ["el cementerio", "cimitirul", "the cemetery"], ["lleva flores", "duce flori", "takes flowers"]],
      rows: [
        [
          group([[pic("muertos-catrina")], ["### México\n**1 y 2 de noviembre**\nDía de los Muertos\nHay altares, calaveras y música."]]),
          group([[pic("muertos-flor")], ["### España\n**1 de noviembre**\nDía de Todos los Santos\nLa familia lleva flores al cementerio."]]),
        ],
      ],
    },
    {
      key: "mexico-o-espana",
      title: "¿México o España?",
      description: "Arrastra cada tarjeta a su país.",
      rows: [
        [
          group([[img("bandera-mexico", "Una bandera verde, blanca y roja")], ["### México"]], { id: "g-mexico" }),
          group([[img("bandera-espana", "Una bandera roja y amarilla")], ["### España"]], { id: "g-espana" }),
        ],
        ["el Día de los Muertos", "solo el 1 de noviembre", "la Catrina"].map((w) => word(w)),
        ["el Día de Todos los Santos", "el pan de muerto", "el 1 y el 2 de noviembre"].map((w) => word(w)),
        [
          classify({
            categories: [["g-mexico", "el Día de los Muertos", "la Catrina", "el pan de muerto", "el 1 y el 2 de noviembre"], ["g-espana", "solo el 1 de noviembre", "el Día de Todos los Santos"]],
            explanation: "¡Muy bien! México: dos días. España: un día, Todos los Santos.",
          }),
        ],
      ],
      vocab: [["solo", "doar, numai", "only"]],
    },
    {
      key: "mira-y-elige",
      title: "Mira y elige",
      description: "Mira el dibujo y elige.",
      rows: [
        ...askRow([
          ["q1", [[pic("muertos-catrina")], ["¿Qué lleva la Catrina?"]], ["sombrero", "gorra", "gafas de sol"], [1, 0, 2], "Lleva sombrero con flores. ¡Qué elegante!"],
          ["q2", [[pic("muertos-foto")], ["¿Quién está en la foto?"]], ["la abuela", "la hija", "el tío"], [2, 1, 0], "Es la abuela. La familia recuerda a la abuela."],
        ]),
        ...askRow([
          ["q3", [[pic("muertos-cementerio")], ["¿Dónde hay flores y velas?"]], ["en el cementerio", "en la playa", "en la cocina"], [2, 0, 1], "Es de noche y la familia está en el cementerio."],
          ["q4", [[pic("muertos-pan")], ["¿Qué comemos?"]], ["pan de muerto", "paella", "queso"], [0, 2, 1], "Es pan con azúcar: el pan de muerto."],
        ]),
      ],
    },
    {
      key: "un-dia-de-fiesta",
      title: "Un día de fiesta",
      description: "Ordena el día de la familia.",
      vocab: [["primero", "mai întâi", "first"], ["después", "apoi", "then"], ["por la tarde", "după-amiaza", "in the afternoon"], ["por la noche", "seara, noaptea", "at night"]],
      rows: [
        ["Por la noche, cenamos con música."].map(slate),
        ["Primero, desayunamos a las nueve."].map(slate),
        ["A las doce, nos acostamos."].map(slate),
        ["Después, compramos flores y velas."].map(slate),
        ["Por la tarde, hacemos el altar."].map(slate),
        [
          sort({
            items: ["Primero, desayunamos a las nueve.", "Después, compramos flores y velas.", "Por la tarde, hacemos el altar.", "Por la noche, cenamos con música.", "A las doce, nos acostamos."],
            explanation: "¡Perfecto! Primero, después, por la tarde, por la noche… ¡y a la cama!",
          }),
        ],
      ],
    },
    {
      key: "la-palabra-que-falta",
      title: "La palabra que falta",
      description: "Arrastra el verbo.",
      rows: [
        [["altar", "La familia ___ el altar."], ["foto", "Yo ___ la foto en el altar."]].map(([x, t]) => group([[pic(`muertos-${x}`)], [box(t, { id: `v-${x}` })]])),
        [
          group([[pic("muertos-pan")], [box("Nosotros ___ pan de muerto.", { id: "v-pan" })]]),
          group([[pic("ocio-musica")], [box("Los niños ___ música.", { id: "v-musica" })]]),
        ],
        [group([["comemos", "hace", "escuchan", "pongo"].map((w) => word(w))])],
        [
          drag({
            items: ["comemos", "hace", "escuchan", "pongo"],
            targets: [["v-altar", "hace"], ["v-foto", "pongo"], ["v-pan", "comemos"], ["v-musica", "escuchan"]],
            explanation: "¡Muy bien! La familia hace, yo pongo, nosotros comemos y los niños escuchan.",
          }),
        ],
      ],
      vocab: [["los niños", "copiii", "the children"]],
    },
    {
      key: "verdad-o-no",
      title: "¿Verdadero o falso?",
      description: "Lee y elige.",
      vocab: [["verdadero", "adevărat", "true"], ["falso", "fals", "false"], ["diciembre", "decembrie", "December"]],
      rows: [
        ...askRow([
          ["f1", [["### 1\nEl Día de los Muertos es en diciembre."]], ["falso", "verdadero"], [1, 0], "Es en noviembre: el 1 y el 2."],
          ["f2", [["### 2\nEn la fiesta hay música y comida."]], ["verdadero", "falso"], [0, 1], "¡Sí! No es una fiesta triste."],
          ["f3", [["### 3\nEl pan de muerto es una flor."]], ["falso", "verdadero"], [1, 0], "Es comida: es pan con azúcar."],
        ]),
      ],
    },
    {
      key: "escribe",
      title: "Escribe la palabra",
      description: "Mira el dibujo y escribe.",
      rows: [
        ...[[["vela", "la ___"], ["flor", "la ___"], ["foto", "la ___"]], [["pan", "el ___ de muerto"], ["calavera", "la ___"], ["altar", "el ___"]]].map((row) =>
          row.map(([x, t]) => group([[pic(`muertos-${x}`)], [box(t, { id: `w-${x}` })]]))),
        [
          blanks({
            blanks: [["w-vela", "vela", "la vela"], ["w-flor", "flor", "la flor"], ["w-foto", "foto", "la foto"], ["w-pan", "pan", "el pan", "el pan de muerto"], ["w-calavera", "calavera", "la calavera"], ["w-altar", "altar", "el altar"]],
            explanation: "¡Genial! ¿Te gusta esta fiesta?",
          }),
        ],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "Lee las frases.",
      rows: [
        [
          findErrors({
            prompt: "Toca las tres frases que están mal.",
            items: ["En el altar hay velas", "El flor es naranja", "La fiesta es en noviembre", "Yo pono la foto en el altar", "La familia comen pan", "La Catrina lleva sombrero"],
            errors: { "El flor es naranja": "La flor es naranja", "Yo pono la foto en el altar": "Yo pongo la foto en el altar", "La familia comen pan": "La familia come pan" },
            explanation: "La flor, yo pongo y la familia come.",
          }),
        ],
        ["En el altar hay velas", "El flor es naranja"].map(slate),
        ["La fiesta es en noviembre", "Yo pono la foto en el altar"].map(slate),
        ["La familia comen pan", "La Catrina lleva sombrero"].map(slate),
      ],
      vocab: [["naranja", "portocaliu / portocalie", "orange"]],
    },
  ],
};
