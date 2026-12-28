// A1 · Unidad 1 (Somos familia) · Lección 8: Introducción al mundo hispano — Los países donde se habla español.
import { img, btn, box, group, card, choice, drag, match, sort, classify, blanks, findErrors } from "../lib/blocks.mjs";

// alt texts describe the picture without naming the country, so they never give the answer away.
const FLAG = {
  espana: "Una bandera roja y amarilla",
  mexico: "Una bandera verde, blanca y roja con un dibujo en el centro",
  cuba: "Una bandera azul y blanca con un triángulo rojo y una estrella",
  "costa-rica": "Una bandera azul, blanca y roja con cinco líneas",
  colombia: "Una bandera amarilla, azul y roja",
  peru: "Una bandera roja, blanca y roja",
  chile: "Una bandera blanca, roja y azul con una estrella",
  argentina: "Una bandera azul claro y blanca con un sol",
};
const SIGHT = {
  espana: "Una guitarra",
  mexico: "Una pirámide y un cactus",
  cuba: "Un coche antiguo de color rosa y una palmera",
  "costa-rica": "Un volcán y un tucán",
  colombia: "Una taza de café",
  peru: "Montañas, casas antiguas y una llama",
  chile: "Tres estatuas grandes de piedra",
  argentina: "Un hombre y una mujer bailan",
};
const flag = (slug) => img(`bandera-${slug}`, FLAG[slug]);
const sight = (slug) => img(`hispano-${slug}`, SIGHT[slug]);
const country = (slug, name, capital, nat) => group([[flag(slug)], [`### ${name}\nCapital: **${capital}**\n${nat}`]]);
const typical = (slug, name, thing, color) => card({ img: `hispano-${slug}`, alt: SIGHT[slug], label: name }, thing, { color });
const MAP = img("hispano-mapa", "Mapa de España y América: España, México, Cuba, Costa Rica, Colombia, Perú, Chile y Argentina");
const green = (label) => btn(label, { color: "green" });
const slate = (label) => btn(label, { color: "slate" });

export default {
  lesson: "27cdfc79-3513-4fcb-8a01-b7818e48a1f1",
  pages: [
    {
      key: "mapa",
      title: "El mundo hispano",
      description: "",
      vocab: [
        ["el mundo hispano", "lumea hispanică", "the Spanish-speaking world"],
        ["el mapa", "harta", "map"],
        ["el país / los países", "țara / țările", "country / countries"],
        ["hablan español", "vorbesc spaniolă", "they speak Spanish"],
        ["hablan portugués", "vorbesc portugheză", "they speak Portuguese"],
        ["naranja", "portocaliu", "orange"],
        ["también", "de asemenea", "also"],
        ["América", "America", "the Americas"],
      ],
      rows: [
        [MAP, "### Naranja = español\nEn **20 países** hablan español.\nEspaña está en Europa. México, Cuba y Perú están en América.\nEn África también: en **Guinea Ecuatorial**.\nEn Brasil hablan **portugués**."],
      ],
    },
    {
      key: "paises-1",
      title: "Países y capitales (1)",
      description: "",
      slide: true,
      vocab: [
        ["la capital", "capitala", "capital city"],
        ["México", "Mexic", "Mexico"],
        ["Cuba", "Cuba", "Cuba"],
        ["cubano / cubana", "cubanez / cubaneză", "Cuban"],
        ["La Habana", "Havana", "Havana"],
        ["Costa Rica", "Costa Rica", "Costa Rica"],
        ["costarricense", "costarican / costaricană", "Costa Rican"],
      ],
      rows: [
        [
          country("espana", "España", "Madrid", "español · española"),
          country("mexico", "México", "Ciudad de México", "mexicano · mexicana"),
          country("cuba", "Cuba", "La Habana", "cubano · cubana"),
          country("costa-rica", "Costa Rica", "San José", "costarricense"),
        ],
      ],
    },
    {
      key: "paises-2",
      title: "Países y capitales (2)",
      description: "",
      slide: true,
      vocab: [
        ["Colombia", "Columbia", "Colombia"],
        ["colombiano / colombiana", "columbian / columbiană", "Colombian"],
        ["Perú", "Peru", "Peru"],
        ["peruano / peruana", "peruan / peruană", "Peruvian"],
        ["Chile", "Chile", "Chile"],
        ["chileno / chilena", "chilian / chiliană", "Chilean"],
        ["Argentina", "Argentina", "Argentina"],
      ],
      rows: [
        [
          country("colombia", "Colombia", "Bogotá", "colombiano · colombiana"),
          country("peru", "Perú", "Lima", "peruano · peruana"),
          country("chile", "Chile", "Santiago", "chileno · chilena"),
          country("argentina", "Argentina", "Buenos Aires", "argentino · argentina"),
        ],
      ],
    },
    {
      key: "que-hay",
      title: "Un viaje por el mundo hispano",
      description: "Mira el dibujo y gira la tarjeta.",
      vocab: [
        ["el viaje", "călătoria", "trip"],
        ["la guitarra", "chitara", "guitar"],
        ["la pirámide", "piramida", "pyramid"],
        ["el coche", "mașina", "car"],
        ["el volcán", "vulcanul", "volcano"],
        ["el café", "cafeaua", "coffee"],
        ["la montaña", "muntele", "mountain"],
        ["la estatua", "statuia", "statue"],
        ["el tango", "tangoul", "tango"],
      ],
      rows: [
        [typical("espana", "España", "la guitarra", "red"), typical("mexico", "México", "la pirámide", "green"), typical("cuba", "Cuba", "el coche", "blue"), typical("costa-rica", "Costa Rica", "el volcán", "amber")],
        [typical("colombia", "Colombia", "el café", "amber"), typical("peru", "Perú", "la montaña", "red"), typical("chile", "Chile", "la estatua", "slate"), typical("argentina", "Argentina", "el tango", "blue")],
      ],
    },
    {
      key: "bandera-pais",
      title: "¿Qué país es?",
      description: "Une la bandera con el país.",
      vocab: [["la bandera", "steagul", "flag"]],
      rows: [
        [flag("cuba"), flag("chile"), flag("peru")],
        [flag("mexico"), flag("argentina"), flag("colombia")],
        [btn("Argentina"), btn("Perú"), btn("Cuba"), btn("Colombia"), btn("Chile"), btn("México")],
        [match({ pairs: [["bandera-cuba", "Cuba"], ["bandera-chile", "Chile"], ["bandera-peru", "Perú"], ["bandera-mexico", "México"], ["bandera-argentina", "Argentina"], ["bandera-colombia", "Colombia"]], explanation: "¡Muy bien! Seis banderas, seis países y una lengua: el español." })],
      ],
    },
    {
      key: "numeros-mapa",
      title: "¿Dónde está?",
      description: "Mira el mapa y arrastra el país a su número.",
      rows: [
        [
          img("hispano-mapa-numeros", "Mapa de América con los números del 1 al 6"),
          group([[box("1", { id: "n1" }), box("2", { id: "n2" })], [box("3", { id: "n3" }), box("4", { id: "n4" })], [box("5", { id: "n5" }), box("6", { id: "n6" })]]),
        ],
        [group([[btn("Perú"), btn("Argentina"), btn("México")], [btn("Chile"), btn("Cuba"), btn("Colombia")]])],
        [drag({ items: ["Perú", "Argentina", "México", "Chile", "Cuba", "Colombia"], targets: [["n1", "México"], ["n2", "Cuba"], ["n3", "Colombia"], ["n4", "Perú"], ["n5", "Chile"], ["n6", "Argentina"]], explanation: "¡Genial! Chile es largo y está al lado de Argentina." })],
      ],
    },
    {
      key: "hablan-espanol",
      title: "¿Hablan español?",
      description: "Pon cada país en su grupo.",
      vocab: [["Brasil", "Brazilia", "Brazil"]],
      rows: [
        [btn("México"), btn("Brasil"), btn("Perú"), btn("Francia")],
        [btn("Italia"), btn("Colombia"), btn("Rumanía"), btn("Costa Rica")],
        [group([["### Sí, hablan español"]], { id: "g-si" }), group([["### No, otro idioma"]], { id: "g-no" })],
        [classify({ categories: [["g-si", "México", "Perú", "Colombia", "Costa Rica"], ["g-no", "Brasil", "Francia", "Italia", "Rumanía"]], explanation: "Brasil está en América, pero allí hablan portugués." })],
      ],
    },
    {
      key: "capitales",
      title: "El país y su capital",
      description: "Une el país con su capital.",
      slide: true,
      rows: [
        [btn("España"), btn("Cuba"), btn("Colombia"), btn("Perú"), btn("Chile"), btn("Argentina")],
        [green("Lima"), green("Madrid"), green("Santiago"), green("La Habana"), green("Buenos Aires"), green("Bogotá")],
        [match({ pairs: [["España", "Madrid"], ["Cuba", "La Habana"], ["Colombia", "Bogotá"], ["Perú", "Lima"], ["Chile", "Santiago"], ["Argentina", "Buenos Aires"]], explanation: "¡Perfecto! Ya conoces seis capitales del mundo hispano." })],
      ],
    },
    {
      key: "donde-estoy",
      title: "Martin viaja",
      description: "Mira la foto de Martin. ¿Dónde está?",
      vocab: [["al lado de", "lângă", "next to"], ["aquí", "aici", "here"], ["bailar", "a dansa", "to dance"], ["Son muy grandes", "Sunt foarte mari", "They are very big"]],
      rows: [
        [sight("mexico")],
        ...choice("«¡Hola! Estoy al lado de una pirámide.»", ["*Martin está en México.", "Martin está en Cuba.", "Martin está en España."], "La pirámide está en México."),
        [sight("argentina")],
        ...choice("«¡Hola! Aquí bailan tango.»", ["Martin está en Perú.", "*Martin está en Argentina.", "Martin está en Costa Rica."], "El tango es típico de Argentina."),
        [sight("chile")],
        ...choice("«¡Hola! Las estatuas son muy grandes.»", ["Martin está en Colombia.", "Martin está en Brasil.", "*Martin está en Chile."], "Las estatuas son de la Isla de Pascua, en Chile."),
      ],
    },
    {
      key: "nacionalidad",
      title: "¿De dónde son?",
      description: "Arrastra la nacionalidad a su frase.",
      rows: [
        [
          group([[flag("cuba")], [box("Ana es de Cuba. Es…")]]),
          group([[flag("peru")], [box("Luis es de Perú. Es…")]]),
          group([[flag("chile")], [box("Eva es de Chile. Es…")]]),
          group([[flag("colombia")], [box("Pablo es de Colombia. Es…")]]),
        ],
        [group([[btn("peruano"), btn("chilena"), btn("colombiano")], [btn("cubana"), btn("cubano"), btn("colombiana")]])],
        [drag({ items: ["peruano", "chilena", "colombiano", "cubana", "cubano", "colombiana"], targets: [["Ana es de Cuba. Es…", "cubana"], ["Luis es de Perú. Es…", "peruano"], ["Eva es de Chile. Es…", "chilena"], ["Pablo es de Colombia. Es…", "colombiano"]], explanation: "Ana y Eva: -a. Luis y Pablo: -o. ¡Muy bien!" })],
      ],
    },
    {
      key: "norte-sur",
      title: "De norte a sur",
      description: "Pon los países en orden: primero el norte, después el sur.",
      vocab: [["el norte", "nordul", "north"], ["el sur", "sudul", "south"], ["primero", "mai întâi", "first"], ["después", "apoi", "then"]],
      rows: [
        [MAP],
        [btn("Perú"), btn("México"), btn("Argentina"), btn("Costa Rica")],
        [sort({ items: ["México", "Costa Rica", "Perú", "Argentina"], explanation: "México está en el norte y Argentina, en el sur." })],
      ],
    },
    {
      key: "escribe-pais",
      title: "Escribe el país",
      description: "Mira el dibujo y escribe el país.",
      rows: [
        [
          group([[sight("peru")], [box("P _ _ _", { id: "w-peru" })]]),
          group([[sight("cuba")], [box("C _ _ _", { id: "w-cuba" })]]),
          group([[sight("mexico")], [box("M _ _ _ _ _", { id: "w-mexico" })]]),
        ],
        [
          group([[sight("colombia")], [box("C _ _ _ _ _ _ _", { id: "w-colombia" })]]),
          group([[sight("argentina")], [box("A _ _ _ _ _ _ _ _", { id: "w-argentina" })]]),
          group([[sight("espana")], [box("E _ _ _ _ _", { id: "w-espana" })]]),
        ],
        [blanks({ blanks: [["w-peru", "Perú"], ["w-cuba", "Cuba"], ["w-mexico", "México"], ["w-colombia", "Colombia"], ["w-argentina", "Argentina"], ["w-espana", "España"]], explanation: "¡Genial! Perú y México tienen acento, y España tiene ñ." })],
      ],
    },
    {
      key: "errores-mundo",
      title: "¿Qué está mal?",
      description: "",
      rows: [
        [MAP],
        [findErrors({ prompt: "Toca las dos frases que están mal.", items: ["La Habana está en Cuba.", "La capital de Perú es Madrid.", "El tango es de Argentina.", "En Brasil hablan español.", "España está en Europa."], errors: { "La capital de Perú es Madrid.": "La capital de Perú es Lima.", "En Brasil hablan español.": "En Brasil hablan portugués." }, explanation: "Madrid es la capital de España, y en Brasil hablan portugués." })],
        [slate("La Habana está en Cuba.")],
        [slate("La capital de Perú es Madrid.")],
        [slate("El tango es de Argentina.")],
        [slate("En Brasil hablan español.")],
        [slate("España está en Europa.")],
      ],
    },
  ],
};
