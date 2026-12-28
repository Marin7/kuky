// A1 · Unidad 2 (Mi casa es tu casa) · Lección 8: Costumbres para saludar y presentarse en España — Dos besos, la mano, el abrazo; Te presento a…; tú y usted.
import { img, btn, box, group, card, choice, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

const blue = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w, o) => btn(w, { color: "slate", size: "LARGE", ...o });
const ALT = {
  "saludar-besos": "Paula y Ana, muy cerca; dos corazones", "saludar-mano": "Martin y un hombre con gafas en la oficina", "saludar-abrazo": "Martin y un amigo, muy contentos",
  "saludar-ascensor": "Paula y una mujer mayor en el ascensor", "tu-q": "Martin habla con Ana, una chica joven", "usted-q": "Martin habla con una mujer mayor",
  "familia-abuelo": "Un hombre mayor con gafas y bigote gris", "gente-camarera": "Una mujer con un café y un zumo", martin: "Martin, un chico con barba que sonríe", paula: "Paula, la profesora, sonríe",
};
const pic = (name) => img(name, ALT[name]);
const TALK = ["— ¡Hola, Martin! Te presento a Ana.", "— ¡Hola, Ana! Encantado. Soy Martin.", "— Encantada, Martin. ¿De dónde eres?", "— Soy de Rumanía. ¿Y tú?", "— Yo soy de Madrid."];

export default {
  lesson: "219d9818-1780-4b22-a93d-038bbfcca237",
  pages: [
    {
      key: "como-saludan",
      title: "Así saludan en España",
      description: "",
      slide: true,
      vocab: [
        ["la costumbre", "obiceiul", "custom"], ["saludar", "a saluta", "to greet"], ["dos besos", "doi pupici (pe obraji)", "two kisses (on the cheeks)"], ["la mano", "mâna", "hand / handshake"],
        ["el abrazo", "îmbrățișarea", "hug"], ["los amigos", "prietenii", "friends"], ["el trabajo", "munca / serviciul", "work"],
      ],
      rows: [
        [
          group([[pic("saludar-besos")], ["### Dos besos\nCon amigos, con la familia y también con personas nuevas."]]),
          group([[pic("saludar-mano")], ["### La mano\nEn el trabajo."]]),
          group([[pic("saludar-abrazo")], ["### El abrazo\nCon la familia y con amigos."]]),
        ],
      ],
    },
    {
      key: "te-presento",
      title: "Te presento a Ana",
      description: "",
      slide: true,
      vocab: [
        ["presentar", "a prezenta", "to introduce"], ["Te presento a…", "Ți-o / ți-l prezint pe…", "This is… (introducing)"], ["Encantado / Encantada", "Încântat / Încântată", "Pleased to meet you"], ["Mucho gusto", "Îmi pare bine", "Nice to meet you"],
      ],
      rows: [
        [
          img("presentar", "Paula dice: «Te presento a Ana». Martin dice: «Encantado». Ana dice: «Encantada»"),
          "### Paula\n«Martin, **te presento a** Ana.»\n### Martin\n«Encantad**o**.»\n### Ana\n«Encantad**a**.»\nTambién: **Mucho gusto.**",
        ],
      ],
    },
    {
      key: "tu-usted",
      title: "¿Tú o usted?",
      description: "",
      slide: true,
      vocab: [
        ["usted", "dumneavoastră", "you (formal)"], ["¿Cómo se llama?", "Cum vă numiți?", "What is your name? (formal)"], ["¿Cómo está?", "Ce mai faceți?", "How are you? (formal)"],
        ["¿De dónde es?", "De unde sunteți?", "Where are you from? (formal)"], ["¿Y usted?", "Și dumneavoastră?", "And you? (formal)"], ["una persona mayor", "o persoană în vârstă", "an older person"], ["joven / jóvenes", "tânăr / tineri", "young"],
      ],
      rows: [
        [
          group([[img("presentar-tu", "Martin pregunta a Ana: «¿Cómo te llamas?»")], ["### tú\nAmigos, familia, personas jóvenes.\n¿Cómo **estás**? ¿De dónde **eres**?"]]),
          group([[img("presentar-usted", "Martin pregunta a una mujer mayor: «¿Cómo se llama?»")], ["### usted\nPersonas mayores.\n¿Cómo **está**? ¿De dónde **es**?"]]),
        ],
        ["En España la gente usa mucho **tú**."],
      ],
    },
    {
      key: "que-hacen",
      title: "¿Besos, mano o abrazo?",
      description: "Mira el dibujo y une.",
      rows: [
        [pic("saludar-mano"), pic("saludar-abrazo"), pic("saludar-besos")],
        [blue("dos besos"), blue("la mano"), blue("el abrazo")],
        [match({ pairs: [["saludar-mano", "la mano"], ["saludar-abrazo", "el abrazo"], ["saludar-besos", "dos besos"]], explanation: "La mano en el trabajo; besos y abrazos con amigos y familia." })],
      ],
    },
    {
      key: "encantado-encantada",
      title: "¿Encantado o encantada?",
      description: "¿Qué dice cada persona? Pon los nombres en su grupo.",
      rows: [
        [group([["### Encantado"]], { id: "g-o" }), group([["### Encantada"]], { id: "g-a" })],
        [blue("Martin"), blue("Paula"), blue("el abuelo")],
        [blue("la camarera"), blue("el profesor"), blue("la abuela")],
        [classify({ categories: [["g-o", "Martin", "el abuelo", "el profesor"], ["g-a", "Paula", "la camarera", "la abuela"]], explanation: "Martin dice «encantado»; Paula dice «encantada». «Mucho gusto» no cambia." })],
      ],
    },
    {
      key: "clasifica-tu-usted",
      title: "¿Con Ana o con la abuela?",
      description: "Pon cada pregunta en su grupo.",
      rows: [
        [group([["### tú"], [pic("tu-q")]], { id: "g-tu" }), group([["### usted"], [pic("usted-q")]], { id: "g-usted" })],
        [blue("¿Cómo está?"), blue("¿Cómo te llamas?"), blue("¿De dónde es?"), blue("¿Y tú?")],
        [blue("¿De dónde eres?"), blue("¿Y usted?"), blue("¿Cómo estás?"), blue("¿Cómo se llama?")],
        [
          classify({
            categories: [["g-tu", "¿Cómo te llamas?", "¿Y tú?", "¿De dónde eres?", "¿Cómo estás?"], ["g-usted", "¿Cómo está?", "¿De dónde es?", "¿Y usted?", "¿Cómo se llama?"]],
            explanation: "Tú: te llamas, estás, eres. Usted: se llama, está, es.",
          }),
        ],
      ],
    },
    {
      key: "que-dices",
      title: "¿Qué dices?",
      description: "Estás en España. Lee y elige.",
      vocab: [["el ascensor", "liftul", "lift"], ["la comida", "masa de prânz", "lunch"]],
      rows: [
        [pic("saludar-ascensor")],
        ...choice("Estás en el ascensor con una persona. ¿Qué dices?", ["*¡Hola! Buenos días.", "Te presento a Paula.", "No dices «hola»."], "En España la gente saluda en el ascensor."),
        ...choice("Son las 13:00, antes de la comida. ¿Qué dices?", ["Buenas noches.", "*Buenos días.", "¡Adiós!"], "En España la comida es a las 14:00. Antes: «Buenos días»."),
        [pic("usted-q")],
        ...choice("Hablas con una persona mayor. ¿Qué preguntas?", ["¿Cómo te llamas?", "¿Y tú?", "*¿Cómo está usted?"], "Con una persona mayor: usted."),
      ],
    },
    {
      key: "conversacion-presentar",
      title: "Paula, Martin y Ana",
      description: "Paula habla primero. Ordena la conversación.",
      rows: [
        [pic("paula"), pic("martin"), pic("tu-q")],
        ...[3, 0, 4, 2, 1].map((i) => [TALK[i]]),
        [sort({ items: TALK, explanation: "¡Muy bien! «Te presento a Ana» → «Encantado» → «Encantada»." })],
      ],
    },
    {
      key: "palabra-que-falta",
      title: "La palabra que falta",
      description: "Lee y arrastra las palabras.",
      rows: [
        [
          group([[pic("paula")], [box("Paula: «Martin, te ___ a Ana.»", { id: "d-1" })]]),
          group([[pic("martin")], [box("Martin: «___, Ana.»", { id: "d-2" })]]),
          group([[pic("saludar-besos")], [box("Paula y Ana: dos ___", { id: "d-3" })]]),
        ],
        [
          group([[pic("saludar-mano")], [box("En el trabajo: la ___", { id: "d-4" })]]),
          group([[pic("usted-q")], [box("«¿Cómo está ___?»", { id: "d-5" })]]),
        ],
        [group([[blue("besos"), blue("usted"), blue("Encantado"), blue("mano"), blue("tú"), blue("presento")]])],
        [
          drag({
            items: ["besos", "usted", "Encantado", "mano", "tú", "presento"],
            targets: [["d-1", "presento"], ["d-2", "Encantado"], ["d-3", "besos"], ["d-4", "mano"], ["d-5", "usted"]],
            explanation: "¡Perfecto! «¿Cómo está?» va con usted; «¿Cómo estás?» va con tú.",
          }),
        ],
      ],
    },
    {
      key: "verdad-mentira",
      title: "¿Verdad o mentira?",
      description: "Costumbres en España.",
      vocab: [["verdad / mentira", "adevărat / fals", "true / false"]],
      rows: [
        ...choice("Dos amigas saludan con dos besos.", ["*Verdad", "Mentira"], "Verdad: dos besos, no tres."),
        ...choice("En el trabajo siempre saludas con el abrazo.", ["Verdad", "*Mentira"], "Mentira: en el trabajo, normalmente, la mano."),
        ...choice("La gente usa mucho «tú».", ["*Verdad", "Mentira"], "Verdad: con amigos, en clase, en la cafetería…"),
        ...choice("A las 13:00 la gente dice «Buenas noches».", ["Verdad", "*Mentira"], "Mentira: a las 13:00 la gente dice «Buenos días»."),
      ],
    },
    {
      key: "escribe-saludo",
      title: "Escribe la palabra",
      description: "Completa las frases.",
      rows: [
        [
          group([[pic("saludar-besos")], [box("Dos b _ _ _ _", { id: "w-1" })]]),
          group([[pic("saludar-mano")], [box("La m _ _ _", { id: "w-2" })]]),
          group([[pic("saludar-abrazo")], [box("El a _ _ _ _ _", { id: "w-3" })]]),
        ],
        [
          group([[pic("paula")], [box("Paula: «E _ _ _ _ _ _ _ _.»", { id: "w-4" })]]),
          group([[pic("martin")], [box("Martin: «Mucho g _ _ _ _.»", { id: "w-5" })]]),
          group([[pic("usted-q")], [box("«¿Y u _ _ _ _?»", { id: "w-6" })]]),
        ],
        [blanks({ blanks: [["w-1", "besos"], ["w-2", "mano"], ["w-3", "abrazo"], ["w-4", "encantada"], ["w-5", "gusto"], ["w-6", "usted"]], explanation: "¡Genial! Paula es una mujer: encantada." })],
      ],
    },
    {
      key: "errores-saludo",
      title: "¿Qué está mal?",
      description: "",
      rows: [
        [pic("martin"), pic("paula"), pic("usted-q")],
        [
          findErrors({
            prompt: "Toca las tres frases que están mal.",
            items: ["Paula: «Te presento a Martin.»", "Martin: «Encantada, Ana.»", "Ana: «Mucho gusto.»", "¿Cómo estás usted?", "En España, dos besos.", "Martin, ¿cómo se llamas?"],
            errors: { "Martin: «Encantada, Ana.»": "Martin: «Encantado, Ana.»", "¿Cómo estás usted?": "¿Cómo está usted?", "Martin, ¿cómo se llamas?": "Martin, ¿cómo te llamas?" },
            explanation: "Martin dice «encantado»; usted → está; tú → te llamas.",
          }),
        ],
        [slate("Paula: «Te presento a Martin.»"), slate("Martin: «Encantada, Ana.»")],
        [slate("Ana: «Mucho gusto.»"), slate("¿Cómo estás usted?")],
        [slate("En España, dos besos."), slate("Martin, ¿cómo se llamas?")],
      ],
    },
  ],
};
