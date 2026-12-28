// A1 · Unidad 1 (Somos familia) · Lección 3: Los verbos ser, estar, vivir, tener, llamarse — Cinco verbos básicos para hablar de ti.
import { img, btn, box, group, question, drag, match, sort, classify, blanks, findErrors } from "../lib/blocks.mjs";

const PAULA = img("ficha-paula", "Ficha de Paula: 31 años, profesora, Rumanía, Bucarest");
const MARTIN = img("ficha-martin", "Ficha de Martin: 32 años, informático, Rumanía, Bucarest");
const CHICA = img("ficha-chica", "Ficha de Chica: 6 años, gata, Bucarest");
const MADRID = img("estar-en-madrid", "Paula con una maleta al lado de un cartel: Madrid");
const BARCELONA = img("estar-en-barcelona", "Martin con una maleta en la playa, al lado de un cartel: Barcelona");
const green = (label) => btn(label, { color: "green" });
const slate = (label) => btn(label, { color: "slate" });

// One page per verb: six people, each with its form. ro/en: the six translations, in the same order.
const PEOPLE = [
  ["yo", "persona-yo", "Paula habla de Paula: «yo»"],
  ["tú", "persona-tu", "Paula habla con Martin: «tú»"],
  ["él / ella", "persona-ella", "Martin habla de Paula: «ella»"],
  ["nosotros", "persona-nosotros", "Paula habla de Paula y Martin: «nosotros»"],
  ["vosotros", "persona-vosotros", "Paula habla con Martin y una amiga: «vosotros»"],
  ["ellos / ellas", "persona-ellos", "Paula habla de Martin y una amiga: «ellos»"],
];
const verbPage = (key, verb, example, forms, ro, en) => {
  const cells = PEOPLE.map(([who, pic, alt], i) => group([[img(pic, alt), `${who}\n### ${forms[i]}`]]));
  return {
    key, title: `El verbo ${verb}`, description: example,
    vocab: PEOPLE.map(([who], i) => [`${who} ${forms[i]}`, ro[i], en[i]]),
    rows: [cells.slice(0, 3), cells.slice(3)],
  };
};

export default {
  lesson: "08cda189-9775-45f9-9755-051377bbeb5e",
  pages: [
    {
      key: "cinco-verbos",
      title: "Cinco verbos",
      description: "",
      vocab: [
        ["el verbo", "verbul", "verb"],
        ["llamarse", "a se numi", "to be called"],
        ["ser", "a fi (cine ești, de unde ești)", "to be (who you are)"],
        ["tener", "a avea", "to have"],
        ["vivir", "a locui, a trăi", "to live"],
        ["estar", "a fi, a se afla (unde, cum)", "to be (where, how)"],
        ["la profesora", "profesoara", "teacher"],
        ["Tengo 31 años", "Am 31 de ani", "I am 31 years old"],
      ],
      rows: [
        [
          group([[img("pregunta-llamas", "Paula saluda; al lado, una etiqueta con su nombre")], ["### llamarse\n**Me llamo** Paula."]]),
          group([[img("pregunta-dedicas", "Paula, la profesora, delante de una pizarra")], ["### ser\n**Soy** profesora."]]),
          group([[img("pregunta-anos", "Una tarta de cumpleaños con las velas 3 y 1")], ["### tener\n**Tengo** 31 años."]]),
        ],
        [
          group([[img("pregunta-vives", "Una calle de Bucarest con una marca roja de mapa sobre una casa")], ["### vivir\n**Vivo** en Bucarest."]]),
          group([[MADRID], ["### estar\nHoy **estoy** en Madrid."]]),
          group([]),
        ],
      ],
    },
    // The first two keep the keys of the pages they replaced («Yo, tú, Paula» and «Di el verbo»), so they take their places.
    verbPage("yo-tu-paula", "ser", "Soy Paula. Soy profesora.",
      ["soy", "eres", "es", "somos", "sois", "son"],
      ["eu sunt", "tu ești", "el / ea este", "noi suntem", "voi sunteți", "ei / ele sunt"],
      ["I am", "you are", "he / she is", "we are", "you (all) are", "they are"]),
    verbPage("tarjetas-verbos", "estar", "Hoy estoy en Madrid. Estoy bien.",
      ["estoy", "estás", "está", "estamos", "estáis", "están"],
      ["eu sunt (unde, cum)", "tu ești (unde, cum)", "el / ea este (unde, cum)", "noi suntem (unde, cum)", "voi sunteți (unde, cum)", "ei / ele sunt (unde, cum)"],
      ["I am (where, how)", "you are (where, how)", "he / she is (where, how)", "we are (where, how)", "you (all) are (where, how)", "they are (where, how)"]),
    verbPage("verbo-vivir", "vivir", "Vivo en Bucarest.",
      ["vivo", "vives", "vive", "vivimos", "vivís", "viven"],
      ["eu locuiesc", "tu locuiești", "el / ea locuiește", "noi locuim", "voi locuiți", "ei / ele locuiesc"],
      ["I live", "you live", "he / she lives", "we live", "you (all) live", "they live"]),
    verbPage("verbo-tener", "tener", "Tengo 31 años.",
      ["tengo", "tienes", "tiene", "tenemos", "tenéis", "tienen"],
      ["eu am", "tu ai", "el / ea are", "noi avem", "voi aveți", "ei / ele au"],
      ["I have", "you have", "he / she has", "we have", "you (all) have", "they have"]),
    verbPage("verbo-llamarse", "llamarse", "Me llamo Paula.",
      ["me llamo", "te llamas", "se llama", "nos llamamos", "os llamáis", "se llaman"],
      ["eu mă numesc", "tu te numești", "el / ea se numește", "noi ne numim", "voi vă numiți", "ei / ele se numesc"],
      ["my name is", "your name is", "his / her name is", "our names are", "your names are", "their names are"]),
    {
      key: "verbo-yo",
      title: "Yo ...",
      description: "Une el verbo con su forma para «yo».",
      vocab: [["la forma", "forma", "form"], ["unir", "a uni", "to match"]],
      rows: [
        [btn("ser"), btn("estar"), btn("tener"), btn("vivir"), btn("llamarse")],
        [green("tengo"), green("me llamo"), green("soy"), green("vivo"), green("estoy")],
        [match({ pairs: [["ser", "soy"], ["estar", "estoy"], ["tener", "tengo"], ["vivir", "vivo"], ["llamarse", "me llamo"]], explanation: "¡Muy bien! Con «yo», muchos verbos terminan en -o: tengo, vivo, me llamo." })],
      ],
    },
    {
      key: "quien-es",
      title: "¿Quién es?",
      description: "Pon cada verbo en su grupo.",
      rows: [
        [btn("viven"), btn("soy"), btn("tenemos"), btn("eres"), btn("está")],
        [btn("sois"), btn("tengo"), btn("son"), btn("vives"), btn("somos")],
        [group([["### yo"]], { id: "g-yo" }), group([["### tú"]], { id: "g-tu" }), group([["### Martin"]], { id: "g-martin" })],
        [group([["### nosotros"]], { id: "g-nosotros" }), group([["### vosotros"]], { id: "g-vosotros" }), group([["### ellos"]], { id: "g-ellos" })],
        [classify({ categories: [["g-yo", "soy", "tengo"], ["g-tu", "eres", "vives"], ["g-martin", "está"], ["g-nosotros", "somos", "tenemos"], ["g-vosotros", "sois"], ["g-ellos", "son", "viven"]], explanation: "¡Genial! Con «nosotros», el verbo termina en -mos: somos, tenemos. Con «ellos», termina en -n: son, viven." })],
      ],
    },
    {
      key: "soy-estoy",
      title: "¿Soy o estoy?",
      description: "Pon cada palabra en su grupo.",
      vocab: [["Soy de Rumanía", "Sunt din România", "I'm from Romania"], ["en casa", "acasă", "at home"], ["bien / mal", "bine / rău", "well / unwell"]],
      rows: [
        [
          group([["### Soy…"], [img("pregunta-llamas", "Paula saluda; al lado, una etiqueta con su nombre")]], { id: "g-soy" }),
          group([["### Estoy…"], [MADRID]], { id: "g-estoy" }),
        ],
        [btn("en Madrid"), btn("profesora"), btn("bien"), btn("Paula")],
        [btn("de Rumanía"), btn("en casa"), btn("informático"), btn("mal")],
        [classify({ categories: [["g-soy", "profesora", "Paula", "de Rumanía", "informático"], ["g-estoy", "en Madrid", "bien", "en casa", "mal"]], explanation: "«Soy» dice quién eres y de dónde eres. «Estoy» dice dónde estás y cómo estás hoy." })],
      ],
    },
    {
      key: "mira-y-elige",
      title: "Mira y elige",
      description: "Elige la frase correcta.",
      vocab: [["la frase", "propoziția", "sentence"], ["elegir", "a alege", "to choose"], ["la gata", "pisica", "cat"]],
      rows: [
        [
          question({ prompt: "¿Cuántos años tiene Paula?", answers: ["Tiene 31 años.", "Es 31 años.", "Está 31 años."], correct: "Tiene 31 años.", explanation: "Para la edad usamos «tener»: tiene 31 años." }),
          question({ prompt: "¿Dónde está Martin hoy?", answers: ["Es en Barcelona.", "Está en Barcelona.", "Tiene Barcelona."], correct: "Está en Barcelona.", explanation: "Para el lugar usamos «estar»: está en Barcelona." }),
          question({ prompt: "¿Qué dice Paula?", answers: ["Soy una gata.", "Vivo una gata.", "Tengo una gata."], correct: "Tengo una gata.", explanation: "Chica es la gata de Paula: «Tengo una gata»." }),
        ],
        [
          group([[PAULA], [btn("Tiene 31 años.", { color: "blue" })], [btn("Es 31 años.", { color: "blue" })], [btn("Está 31 años.", { color: "blue" })]]),
          group([[BARCELONA], [btn("Es en Barcelona.", { color: "blue" })], [btn("Está en Barcelona.", { color: "blue" })], [btn("Tiene Barcelona.", { color: "blue" })]]),
          group([[img("tener-gata", "Paula y Chica, la gata, con un corazón")], [btn("Soy una gata.", { color: "blue" })], [btn("Vivo una gata.", { color: "blue" })], [btn("Tengo una gata.", { color: "blue" })]]),
        ],
      ],
    },
    {
      key: "palabra-martin",
      title: "¿Quién es Martin?",
      description: "Mira la ficha y arrastra el verbo a su frase.",
      vocab: [["la ficha", "fișa", "profile card"], ["informático", "informatician", "IT specialist"], ["hoy", "astăzi", "today"]],
      rows: [
        [MARTIN, BARCELONA],
        [group([[btn("Vive"), btn("está"), btn("Se llama"), btn("Tiene"), btn("Es")]])],
        [box("___ Martin."), box("___ informático."), box("___ 32 años.")],
        [box("___ en Bucarest."), box("Hoy ___ en Barcelona.")],
        [drag({ items: ["Vive", "está", "Se llama", "Tiene", "Es"], targets: [["___ Martin.", "Se llama"], ["___ informático.", "Es"], ["___ 32 años.", "Tiene"], ["___ en Bucarest.", "Vive"], ["Hoy ___ en Barcelona.", "está"]], explanation: "¡Perfecto! Martin vive en Bucarest, pero hoy está en Barcelona." })],
      ],
    },
    {
      key: "pregunta-respuesta",
      title: "Pregunta y respuesta",
      description: "Une la pregunta con su respuesta.",
      vocab: [["la pregunta", "întrebarea", "question"], ["la respuesta", "răspunsul", "answer"], ["¿Dónde estás?", "Unde ești?", "Where are you?"]],
      rows: [
        [btn("¿Cómo te llamas?"), btn("¿Cuántos años tienes?"), btn("¿De dónde eres?")],
        [btn("¿Dónde vives?"), btn("¿Dónde estás?")],
        [green("Estoy en Barcelona."), green("Soy de Rumanía."), green("Me llamo Martin.")],
        [green("Tengo 32 años."), green("Vivo en Bucarest.")],
        [match({ pairs: [["¿Cómo te llamas?", "Me llamo Martin."], ["¿Cuántos años tienes?", "Tengo 32 años."], ["¿De dónde eres?", "Soy de Rumanía."], ["¿Dónde vives?", "Vivo en Bucarest."], ["¿Dónde estás?", "Estoy en Barcelona."]], explanation: "¡Bien! La pregunta y la respuesta usan el mismo verbo: ¿vives? → vivo." })],
      ],
    },
    {
      key: "por-telefono",
      title: "Por teléfono",
      description: "",
      vocab: [["por teléfono", "la telefon", "on the phone"], ["¿Y tú?", "Și tu?", "And you?"], ["Estoy muy bien", "Sunt foarte bine", "I'm very well"]],
      rows: [
        [group([[MADRID, BARCELONA]]), sort({ prompt: "Paula y Martin hablan por teléfono. Pon la conversación en orden.", items: ["— ¡Hola, Martin! ¿Cómo estás?", "— Estoy muy bien. ¿Y tú?", "— Bien, gracias. ¿Dónde estás?", "— Estoy en Barcelona. ¿Y tú?", "— Estoy en Madrid. ¡Hasta luego!", "— ¡Adiós, Paula!"], explanation: "¡Muy bien! «¿Cómo estás?» y «¿Dónde estás?» usan el verbo «estar»." })],
        [btn("— Estoy en Barcelona. ¿Y tú?"), btn("— ¡Hola, Martin! ¿Cómo estás?")],
        [btn("— ¡Adiós, Paula!"), btn("— Bien, gracias. ¿Dónde estás?")],
        [btn("— Estoy en Madrid. ¡Hasta luego!"), btn("— Estoy muy bien. ¿Y tú?")],
      ],
    },
    {
      key: "escribe-chica",
      title: "¿Quién es Chica?",
      description: "Mira la ficha y escribe el verbo.",
      rows: [
        [CHICA, group([[box("Se ___ Chica.")], [box("___ una gata.")], [box("___ 6 años.")], [box("___ en Bucarest.")]])],
        [blanks({ blanks: [["Se ___ Chica.", "llama"], ["___ una gata.", "Es"], ["___ 6 años.", "Tiene"], ["___ en Bucarest.", "Vive", "Está"]], explanation: "¡Genial! Ya puedes presentar a Chica: se llama, es, tiene, vive." })],
      ],
    },
    {
      key: "errores-paula",
      title: "¿Qué está mal?",
      description: "",
      rows: [
        [group([[PAULA, MADRID]]), findErrors({ prompt: "Paula habla. Toca las dos palabras que están mal.", items: ["Me llamo", "Paula.", "Soy", "31 años.", "Vivo", "en Bucarest.", "Hoy", "soy", "en Madrid."], errors: { "Soy": "Tengo", "soy": "estoy" }, explanation: "Para la edad decimos «tengo», y para el lugar, «estoy»." })],
        [slate("Me llamo"), slate("Paula."), slate("Soy"), slate("31 años.")],
        [slate("Vivo"), slate("en Bucarest.")],
        [slate("Hoy"), slate("soy"), slate("en Madrid.")],
      ],
    },
  ],
};
