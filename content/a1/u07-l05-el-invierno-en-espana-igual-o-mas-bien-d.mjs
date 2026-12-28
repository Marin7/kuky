// A1 · Unidad 7 (Hace buen tiempo) · Lección 5: El invierno en España: ¿igual o más bien diferente? — Comparamos el invierno en España y en Rumanía.
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

const ALT = {
  "invierno-bucarest": "Paula y Martin en la calle con abrigo y nieve; −3°", "invierno-madrid": "Paula y Martin en la calle con sol; 9°", "invierno-norte": "Paula con un paraguas y montañas verdes; 12°", "invierno-canarias": "Paula y Martin en la playa con sol; 21°",
  "invierno-esqui": "Martin en la montaña, con nieve y sol", "invierno-chocolate": "Una taza con una bebida marrón y dos churros", "invierno-castanas": "Frutos marrones en un papel", "invierno-sarmale": "Un plato de comida rumana",
  "invierno-mapa": "Mapa de España en enero. Bilbao: 12°. Madrid: 9°. Sevilla: 16°. Sierra Nevada: −2°. Canarias: 21°", "invierno-tarde": "El sol se va. Bucarest: 16:40. Madrid: 17:50",
  "ropa-abrigo": "Ropa marrón, larga", "ropa-banador": "Ropa para nadar", "ropa-bufanda": "Ropa roja con rayas blancas para el cuello", "ropa-gafas-de-sol": "Una cosa roja y negra para los ojos", "ropa-jersey": "Ropa verde de lana", "ropa-camiseta": "Ropa amarilla y corta",
};
const pic = (name) => img(name, ALT[name]);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (name, label, back) => card({ img: name, alt: ALT[name], label }, back, { color: "blue" });
// Framed questions side by side; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, head, answers, show]) => group([...head, ...show.map((i) => [word(answers[i], { id: `${key}-${i}` })])])),
  list.map(([key, , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];

export default {
  lesson: "4ff24720-2474-491f-af78-c356520a3394",
  pages: [
    {
      key: "un-dia-de-enero",
      title: "Un día de enero",
      description: "",
      slide: true,
      vocab: [["el invierno", "iarna", "winter"], ["igual", "la fel", "the same"], ["diferente", "diferit", "different"], ["bajo cero", "sub zero", "below zero"]],
      rows: [[
        group([[pic("invierno-bucarest")], ["### Bucarest\nNieva. Estamos a tres grados **bajo cero**."]]),
        group([[pic("invierno-madrid")], ["### Madrid\nHace sol y frío. Estamos a **nueve** grados."]]),
      ]],
    },
    {
      key: "cuatro-inviernos",
      title: "España: cuatro inviernos",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [["el norte", "nordul", "the north"], ["el centro", "centrul", "the centre"], ["el sur", "sudul", "the south"], ["la isla / las islas", "insula / insulele", "the island / the islands"], ["esquiar", "a schia", "to ski"], ["la montaña", "muntele", "the mountain"]],
      rows: [
        [flip("invierno-norte", "El norte", "En Bilbao llueve mucho y todo está verde."), flip("invierno-madrid", "El centro", "En Madrid hace frío, pero hace sol.")],
        [flip("invierno-esqui", "La montaña", "En Sierra Nevada nieva. ¡Vamos a esquiar!"), flip("invierno-canarias", "Las islas", "En Canarias hace buen tiempo. ¡Vamos a la playa!")],
      ],
    },
    {
      key: "el-mapa",
      title: "El mapa de enero",
      description: "Mira el mapa y escribe el número.",
      rows: [
        [pic("invierno-mapa")],
        [box("En Madrid estamos a ___ grados."), box("En Bilbao estamos a ___ grados.")],
        [box("En Sevilla estamos a ___ grados."), box("En Canarias estamos a ___ grados.")],
        [box("En Sierra Nevada estamos a ___ grados bajo cero.")],
        [blanks({
          blanks: [["En Madrid estamos a ___ grados.", "9", "nueve"], ["En Bilbao estamos a ___ grados.", "12", "doce"], ["En Sevilla estamos a ___ grados.", "16", "dieciséis"], ["En Canarias estamos a ___ grados.", "21", "veintiuno"], ["En Sierra Nevada estamos a ___ grados bajo cero.", "2", "dos"]],
          explanation: "¡Muy bien! En enero, en España hay nieve… ¡y también playa!",
        })],
      ],
    },
    {
      key: "mira-el-mapa",
      title: "¿Dónde hace más frío?",
      description: "Mira el mapa y elige.",
      rows: [
        [pic("invierno-mapa")],
        ...askRow([
          ["m1", [["### ¿Dónde hace **más** frío?"]], ["En Sierra Nevada", "En Bilbao", "En Madrid"], [1, 2, 0], "Sierra Nevada: dos grados bajo cero. ¡Brrr!"],
          ["m2", [["### ¿Dónde hace **más** calor?"]], ["En Canarias", "En Sevilla", "En Madrid"], [1, 0, 2], "En Canarias, 21 grados. Es como la primavera."],
          ["m3", [["### En Bilbao hace…"]], ["menos frío que en Madrid", "más frío que en Madrid", "tanto frío como en Madrid"], [1, 2, 0], "Bilbao: 12 grados. Madrid: 9 grados."],
        ]),
      ],
      vocab: [["más frío que", "mai frig decât", "colder than"], ["menos frío que", "mai puțin frig decât", "less cold than"], ["tanto frío como", "la fel de frig ca", "as cold as"]],
    },
    {
      key: "compara",
      title: "España y Rumanía",
      description: "Arrastra la palabra a la frase.",
      rows: [
        [pic("invierno-bucarest"), pic("invierno-madrid")],
        [box("En Bucarest hace ___ frío que en Madrid.", { id: "c-mas" }), box("En Madrid nieva ___ que en Bucarest.", { id: "c-menos" })],
        [box("El invierno en Madrid es ___ frío.", { id: "c-menos2" }), box("En las dos ciudades llevamos ___.", { id: "c-abrigo" })],
        [group([["abrigo", "más", "bañador"].map((w) => word(w)), [word("menos", { id: "menos-1" }), word("menos", { id: "menos-2" })]])],
        [drag({
          items: ["abrigo", "más", "bañador", "menos-1", "menos-2"],
          targets: [["c-mas", "más"], ["c-menos", "menos-1", "menos-2"], ["c-menos2", "menos-1", "menos-2"], ["c-abrigo", "abrigo"]],
          explanation: "¡Genial! En Madrid nieva poco: el invierno es menos frío.",
        })],
      ],
    },
    {
      key: "cuando-es-de-noche",
      title: "¿A qué hora es de noche?",
      description: "Mira los relojes. Es diciembre.",
      vocab: [["Es de noche", "E noapte", "It's night"], ["antes", "mai devreme, înainte", "earlier, before"], ["más tarde", "mai târziu", "later"], ["el reloj", "ceasul", "the clock"]],
      rows: [
        [pic("invierno-tarde")],
        ...askRow([
          ["t1", [["### En Bucarest, el sol se va…"]], ["a las cinco menos veinte", "a las cuatro y veinte", "a las seis menos diez"], [1, 0, 2], "16:40 → son las cinco menos veinte."],
          ["t2", [["### En Madrid, el sol se va…"]], ["a las seis menos diez", "a las cinco menos diez", "a las seis y diez"], [2, 1, 0], "17:50 → son las seis menos diez."],
          ["t3", [["### En Madrid es de noche…"]], ["más tarde que en Bucarest", "antes que en Bucarest"], [1, 0], "Primero, Bucarest; más de una hora después, Madrid."],
        ]),
      ],
    },
    {
      key: "comida-de-invierno",
      title: "Comida de invierno",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [["el chocolate con churros", "ciocolată caldă cu churros", "hot chocolate with churros"], ["las castañas", "castanele", "the chestnuts"], ["caliente", "fierbinte, cald", "hot"], ["el plato", "felul de mâncare", "the dish"], ["típico / típica", "tipic / tipică", "typical"]],
      rows: [
        [flip("invierno-chocolate", "En España", "chocolate con churros"), flip("invierno-castanas", "En España y en Rumanía", "castañas"), flip("invierno-sarmale", "En Rumanía", "sarmale")],
        ...askRow([
          ["f1", [["### Típico de Madrid, con café o chocolate:"]], ["los churros", "las sarmale"], [1, 0], "En invierno, ¡chocolate caliente con churros!"],
          ["f2", [["### Un plato típico de Rumanía:"]], ["las sarmale", "las castañas"], [1, 0], "Las sarmale son muy típicas en Rumanía."],
        ]),
      ],
    },
    {
      key: "igual-o-diferente",
      title: "¿España, Rumanía o los dos?",
      description: "Arrastra cada frase a su grupo.",
      rows: [
        [group([["### España"]], { id: "g-es" }), group([["### Rumanía"]], { id: "g-ro" }), group([["### ¡Igual en los dos!"]], { id: "g-dos" })],
        ["En enero es invierno.", "En enero hay gente en la playa."].map(slate),
        ["En la capital nieva mucho.", "Hay montañas para esquiar."].map(slate),
        ["El 6 de enero hay regalos de los Reyes."].map(slate),
        ["Comemos sarmale en Navidad."].map(slate),
        [classify({
          categories: [["g-es", "En enero hay gente en la playa.", "El 6 de enero hay regalos de los Reyes."], ["g-ro", "En la capital nieva mucho.", "Comemos sarmale en Navidad."], ["g-dos", "En enero es invierno.", "Hay montañas para esquiar."]],
          explanation: "En los dos países es invierno y hay montañas con nieve. ¡Pero la playa en enero está en Canarias!",
        })],
      ],
      vocab: [["la gente", "oamenii, lumea", "people"], ["el regalo", "cadoul", "the present"], ["los Reyes Magos", "cei trei magi", "the Three Wise Men"], ["la Navidad", "Crăciunul", "Christmas"], ["el país", "țara", "the country"]],
    },
    {
      key: "la-maleta",
      title: "Dos maletas en enero",
      description: "¿Qué llevas? Arrastra cada dibujo a su maleta.",
      rows: [
        [group([["### A Sierra Nevada"], [pic("invierno-esqui")]], { id: "g-nieve" }), group([["### A Canarias"], [pic("invierno-canarias")]], { id: "g-playa" })],
        ["banador", "abrigo", "camiseta"].map((x) => pic(`ropa-${x}`)),
        ["bufanda", "jersey"].map((x) => pic(`ropa-${x}`)),
        [classify({
          categories: [["g-nieve", "ropa-abrigo", "ropa-bufanda", "ropa-jersey"], ["g-playa", "ropa-banador", "ropa-camiseta"]],
          explanation: "¡Muy bien! Es el mismo mes y el mismo país, pero la maleta es muy diferente.",
        })],
      ],
      vocab: [["la maleta", "valiza", "the suitcase"], ["el mismo / la misma", "același / aceeași", "the same"]],
    },
    {
      key: "que-estan-haciendo",
      title: "¿Qué están haciendo?",
      description: "Mira el dibujo y elige.",
      rows: askRow([
        ["h1", [[pic("invierno-esqui")]], ["Martin está esquiando.", "Martin está nadando.", "Martin está durmiendo."], [1, 0, 2], "Hay nieve: está esquiando."],
        ["h2", [[pic("invierno-norte")]], ["Está lloviendo en Bilbao.", "Está nevando en Bilbao.", "Hace calor en Bilbao."], [2, 1, 0], "Paula lleva el paraguas: está lloviendo."],
        ["h3", [[pic("invierno-canarias")]], ["Están en la playa.", "Están esquiando.", "Están en Madrid."], [1, 2, 0], "¡21 grados en enero! Están en Canarias."],
      ]),
    },
    {
      key: "la-postal",
      title: "La postal de Martin",
      description: "Lee la postal y elige.",
      rows: [
        [pic("invierno-esqui"), "### ¡Hola, Paula!\nEstoy en Sierra Nevada. Hace frío, pero hace sol. Esta mañana **he esquiado** y **he visto** el mar desde la montaña. Después **he bebido** chocolate caliente. ¡Hasta luego!\n**Martin**"],
        ...askRow([
          ["p1", [["### ¿Qué tiempo hace?"]], ["Hace frío y sol.", "Llueve mucho.", "Hace calor."], [1, 0, 2], "«Hace frío, pero hace sol»."],
          ["p2", [["### ¿Qué ha hecho esta mañana?"]], ["Ha esquiado.", "Ha nadado.", "Ha dormido."], [2, 0, 1], "«Esta mañana he esquiado»."],
          ["p3", [["### ¿Qué ha visto?"]], ["el mar", "un museo", "a Chica"], [1, 2, 0], "¡Desde Sierra Nevada, con buen tiempo, vemos el mar!"],
        ]),
      ],
      vocab: [["desde", "de la, din", "from"], ["pero", "dar", "but"]],
    },
    {
      key: "escribe",
      title: "Escribe la palabra",
      description: "Completa las frases.",
      rows: [
        [group([[pic("invierno-bucarest")], [box("En Bucarest ___ mucho (nevar).")]]), group([[pic("invierno-norte")], [box("En Bilbao ___ mucho (llover).")]]), group([[pic("invierno-madrid")], [box("En Madrid hace frío y ___.")]])],
        [group([[pic("invierno-canarias")], [box("En Canarias hace ___ tiempo.")]]), group([[pic("invierno-chocolate")], [box("Chocolate con ___.")]])],
        [blanks({
          blanks: [["En Bucarest ___ mucho (nevar).", "nieva"], ["En Bilbao ___ mucho (llover).", "llueve"], ["En Madrid hace frío y ___.", "sol"], ["En Canarias hace ___ tiempo.", "buen"], ["Chocolate con ___.", "churros"]],
          explanation: "¡Perfecto! ¿Y a ti? ¿Qué invierno te gusta más?",
        })],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "Mira el mapa y lee las frases.",
      rows: [
        [pic("invierno-mapa")],
        [findErrors({
          prompt: "Toca las tres frases que no son verdad.",
          items: ["En Canarias hace buen tiempo.", "En Sevilla hace más frío que en Madrid.", "En Sierra Nevada hay nieve.", "En España nunca hace frío.", "En Bilbao llueve mucho.", "En España, enero es en verano."],
          errors: { "En Sevilla hace más frío que en Madrid.": "En Sevilla hace menos frío que en Madrid.", "En España nunca hace frío.": "En España hace frío en invierno.", "En España, enero es en verano.": "En España, enero es en invierno." },
          explanation: "El invierno en España: ¿igual o diferente? ¡Un poco igual y un poco diferente!",
        })],
        ["En Canarias hace buen tiempo.", "En Sevilla hace más frío que en Madrid."].map(slate),
        ["En Sierra Nevada hay nieve.", "En España nunca hace frío."].map(slate),
        ["En Bilbao llueve mucho.", "En España, enero es en verano."].map(slate),
      ],
      vocab: [["un poco", "puțin", "a little"], ["nunca", "niciodată", "never"]],
    },
  ],
};
