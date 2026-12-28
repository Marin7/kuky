// A1 · Unidad 2 (Mi casa es tu casa) · Lección 10: Vivir en España: tipos de vivienda — Piso, ático, estudio, adosado, chalé, casa de pueblo, casa cueva.
import { img, btn, box, group, card, choice, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

const blue = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w, o) => btn(w, { color: "slate", size: "LARGE", ...o });
const ALT = {
  piso: "Un edificio; una flecha hacia una ventana con luz", atico: "Un edificio; una flecha hacia arriba del todo, con terraza", estudio: "Una cama, una mesa, una nevera y un horno en una habitación",
  adosado: "Cuatro casas iguales, unidas", chale: "Una casa grande con árboles, flores y agua", pueblo: "Una casa vieja de piedra", cueva: "Una casa blanca dentro de una montaña",
  edificio: "Muchas ventanas y una puerta grande en la ciudad", ascensor: "Una puerta de metal y dos botones", balcon: "Paula con flores, fuera de su ventana", piscina: "Agua azul en el jardín", garaje: "Un coche rojo dentro de una puerta grande",
};
const pic = (x) => img(`vivienda-${x}`, ALT[x]);
const flip = (x, back) => card({ img: `vivienda-${x}`, alt: ALT[x] }, back, { color: "green" });
const TALK = ["— Martin, ¿vives en casa o en piso?", "— Vivo en piso, en Bucarest.", "— ¿Es grande?", "— No, es pequeño, pero tiene balcón.", "— ¡Qué bien! ¿Y tiene ascensor?", "— Sí, el edificio es nuevo y tiene ascensor."];

export default {
  lesson: "020b416a-7e90-4c84-84a0-df425a1bcde6",
  pages: [
    {
      key: "en-el-edificio",
      title: "En la ciudad",
      description: "",
      slide: true,
      vocab: [
        ["la vivienda", "locuința", "home / housing"], ["el edificio", "clădirea / blocul", "building"], ["el piso", "apartamentul", "flat"], ["el ático", "apartamentul de la ultimul etaj", "top-floor flat"],
        ["el estudio", "garsoniera", "studio flat"], ["arriba", "sus", "at the top / up"], ["vivir en", "a locui în", "to live in"],
      ],
      rows: [
        [
          group([[pic("piso")], ["### el piso\nEstá en el edificio."]]),
          group([[pic("atico")], ["### el ático\nEstá arriba y tiene terraza."]]),
          group([[pic("estudio")], ["### el estudio\nEs pequeño: la cama y la cocina están en la misma habitación."]]),
        ],
        ["En España mucha gente vive en **pisos**."],
      ],
    },
    {
      key: "casas",
      title: "Casas de España",
      description: "",
      slide: true,
      vocab: [
        ["el chalé", "vila / casa cu curte", "detached house"], ["el adosado", "casa înșiruită", "terraced house"], ["la casa de pueblo", "casa de la țară", "village house"], ["la casa cueva", "casa-peșteră", "cave house"], ["la montaña", "muntele", "mountain"],
        ["al lado de", "lângă", "next to"],
      ],
      rows: [
        [
          group([[pic("chale")], ["### el chalé\nEs grande y tiene jardín."]]), group([[pic("adosado")], ["### el adosado\nEstá al lado de otras casas iguales."]]),
          group([[pic("pueblo")], ["### la casa de pueblo\nEs vieja y bonita."]]), group([[pic("cueva")], ["### la casa cueva\nEstá en la montaña, en Granada."]]),
        ],
      ],
    },
    {
      key: "que-tiene",
      title: "¿Qué tiene?",
      description: "Mira el dibujo, di la palabra y gira la tarjeta.",
      vocab: [["el ascensor", "liftul", "lift"], ["el balcón / los balcones", "balconul / balcoanele", "balcony / balconies"], ["la piscina", "piscina", "swimming pool"], ["el garaje", "garajul", "garage"]],
      rows: [[flip("ascensor", "el ascensor"), flip("balcon", "el balcón")], [flip("piscina", "la piscina"), flip("garaje", "el garaje")]],
    },
    {
      key: "une-vivienda",
      title: "¿Qué vivienda es?",
      description: "Une el dibujo y la palabra.",
      rows: [
        [pic("chale"), pic("piso"), pic("cueva")],
        [pic("estudio"), pic("adosado"), pic("atico")],
        [blue("el adosado"), blue("el estudio"), blue("el chalé"), blue("el ático"), blue("la casa cueva"), blue("el piso")],
        [match({ pairs: [["vivienda-chale", "el chalé"], ["vivienda-piso", "el piso"], ["vivienda-cueva", "la casa cueva"], ["vivienda-estudio", "el estudio"], ["vivienda-adosado", "el adosado"], ["vivienda-atico", "el ático"]], explanation: "¡Muy bien! El ático está arriba; el piso, en el centro del edificio." })],
      ],
    },
    {
      key: "edificio-o-casa",
      title: "¿Edificio o casa?",
      description: "Pon cada vivienda en su grupo.",
      rows: [
        [group([["### En el edificio"], [pic("edificio")]], { id: "g-e" }), group([["### Es casa"], [img("cosa-casa", "Una cosa pequeña con techo rojo")]], { id: "g-c" })],
        [blue("el ático"), blue("el chalé"), blue("el piso")],
        [blue("la casa cueva"), blue("el estudio"), blue("el adosado")],
        [classify({ categories: [["g-e", "el ático", "el piso", "el estudio"], ["g-c", "el chalé", "la casa cueva", "el adosado"]], explanation: "Pisos, áticos y estudios están en edificios. El chalé y el adosado son casas." })],
      ],
    },
    {
      key: "adivina",
      title: "¿Dónde vivo?",
      description: "Lee y elige.",
      rows: [
        ...choice("«Mi casa está en la montaña. La puerta es azul.»", ["El ático", "*La casa cueva", "El estudio"], "En Granada hay muchas casas cueva."),
        ...choice("«Vivo arriba. Tengo terraza grande y toda la ciudad.»", ["*El ático", "El adosado", "La casa de pueblo"], "El ático está arriba y tiene terraza."),
        ...choice("«Mi casa es pequeña: la cama está al lado de la cocina.»", ["El chalé", "El adosado", "*El estudio"], "El estudio tiene la cama y la cocina en la misma habitación."),
        ...choice("«Mi casa es grande. Tengo jardín y piscina.»", ["El piso", "*El chalé", "El ático"], "El chalé es grande y tiene jardín."),
      ],
    },
    {
      key: "arrastra-vivienda",
      title: "La palabra que falta",
      description: "Mira el dibujo y arrastra la palabra.",
      rows: [
        [
          group([[pic("piscina")], [box("El chalé tiene ___", { id: "d-1" })]]),
          group([[pic("ascensor")], [box("El edificio tiene ___", { id: "d-2" })]]),
          group([[pic("garaje")], [box("El coche está en el ___", { id: "d-3" })]]),
        ],
        [
          group([[pic("balcon")], [box("Paula está en el ___", { id: "d-4" })]]),
          group([[pic("atico")], [box("El ático está ___", { id: "d-5" })]]),
        ],
        [group([[blue("garaje"), blue("arriba"), blue("piscina"), blue("baño"), blue("balcón"), blue("ascensor")]])],
        [
          drag({
            items: ["garaje", "arriba", "piscina", "baño", "balcón", "ascensor"],
            targets: [["d-1", "piscina"], ["d-2", "ascensor"], ["d-3", "garaje"], ["d-4", "balcón"], ["d-5", "arriba"]],
            explanation: "¡Perfecto! Piscina, ascensor, garaje, balcón: ¡qué bien!",
          }),
        ],
      ],
    },
    {
      key: "anuncios",
      title: "Viaje a España: ¿dónde dormimos?",
      description: "Lee los tres anuncios y elige.",
      vocab: [["el anuncio", "anunțul", "advert"], ["por noche", "pe noapte", "per night"], ["la persona", "persoana", "person"], ["buscar", "a căuta", "to look for"], ["cerca de la playa", "aproape de plajă", "near the beach"]],
      rows: [
        [
          group([[pic("estudio")], ["### Estudio en Madrid\n1 persona\nCocina y baño\n**40 € por noche**"]]),
          group([[pic("chale")], ["### Chalé en Málaga\n8 personas\nJardín y piscina\n**100 € por noche**"]]),
          group([[pic("cueva")], ["### Casa cueva en Granada\n4 personas\n2 dormitorios\n**60 € por noche**"]]),
        ],
        ...choice("Martin busca vivienda para 1 persona, en Madrid.", ["*El estudio", "El chalé", "La casa cueva"], "El estudio es para 1 persona y está en Madrid."),
        ...choice("Paula viaja con su familia: son 8 personas.", ["El estudio", "*El chalé", "La casa cueva"], "El chalé es para 8 personas."),
        ...choice("¿Qué vivienda tiene dos dormitorios?", ["El estudio", "El chalé", "*La casa cueva"], "La casa cueva tiene dos dormitorios."),
        ...choice("¿Qué vivienda tiene piscina?", ["El estudio", "*El chalé", "La casa cueva"], "El chalé tiene jardín y piscina."),
      ],
    },
    {
      key: "conversacion-piso",
      title: "¿Casa o piso?",
      description: "Paula pregunta y Martin responde. Ordena la conversación.",
      vocab: [["pero", "dar", "but"], ["¡Qué bien!", "Ce bine!", "Great!"]],
      rows: [
        [img("paula", "Paula, la profesora, sonríe"), img("martin", "Martin, un chico con barba que sonríe"), pic("piso")],
        ...[3, 0, 5, 2, 1, 4].map((i) => [TALK[i]]),
        [sort({ items: TALK, explanation: "¡Genial! El piso de Martin es pequeño, pero tiene balcón y ascensor." })],
      ],
    },
    {
      key: "adjetivos-vivienda",
      title: "¿Cómo es la casa?",
      description: "Mira el dibujo y elige la frase correcta.",
      rows: [
        [pic("pueblo")],
        ...choice("La casa de pueblo es…", ["viejo.", "*vieja.", "nueva."], "«La casa» es femenino: vieja."),
        [pic("adosado")],
        ...choice("Los adosados son…", ["bonito.", "bonitas.", "*bonitos."], "«Los adosados» es masculino plural: bonitos."),
        [pic("chale")],
        ...choice("El chalé es…", ["*grande.", "grandes.", "pequeña."], "El chalé es una casa: es grande."),
      ],
    },
    {
      key: "escribe-vivienda",
      title: "Escribe la palabra",
      description: "Mira el dibujo y completa.",
      rows: [
        [group([[pic("piso")], [box("el p _ _ _", { id: "w-1" })]]), group([[pic("chale")], [box("el ch _ _ _", { id: "w-2" })]]), group([[pic("atico")], [box("el á _ _ _ _", { id: "w-3" })]])],
        [group([[pic("balcon")], [box("el b _ _ _ _ _", { id: "w-4" })]]), group([[pic("piscina")], [box("la p _ _ _ _ _ _", { id: "w-5" })]]), group([[pic("estudio")], [box("el e _ _ _ _ _ _", { id: "w-6" })]])],
        [blanks({ blanks: [["w-1", "piso"], ["w-2", "chalé"], ["w-3", "ático"], ["w-4", "balcón"], ["w-5", "piscina"], ["w-6", "estudio"]], explanation: "¡Muy bien! Chalé, ático y balcón llevan tilde." })],
      ],
    },
    {
      key: "errores-vivienda",
      title: "¿Qué está mal?",
      description: "",
      rows: [
        [pic("atico"), pic("chale"), pic("garaje"), pic("estudio")],
        [
          findErrors({
            prompt: "Mira los dibujos. Toca las tres frases que están mal.",
            items: ["El ático está arriba.", "El chalé es pequeña.", "El coche está en el garaje.", "El estudio tiene cinco dormitorios.", "El chalé tiene piscina.", "Los piso están en la ciudad."],
            errors: { "El chalé es pequeña.": "El chalé es grande.", "El estudio tiene cinco dormitorios.": "El estudio tiene una habitación.", "Los piso están en la ciudad.": "Los pisos están en la ciudad." },
            explanation: "El chalé es grande, el estudio tiene una habitación y «los pisos» lleva -s.",
          }),
        ],
        [slate("El ático está arriba."), slate("El chalé es pequeña.")],
        [slate("El coche está en el garaje."), slate("El estudio tiene cinco dormitorios.")],
        [slate("El chalé tiene piscina."), slate("Los piso están en la ciudad.")],
      ],
    },
  ],
};
