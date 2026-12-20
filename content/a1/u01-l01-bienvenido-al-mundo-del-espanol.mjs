// A1 · Unidad 1 (Saludos y presentaciones) · Lección 1: Bienvenido al mundo del español — Saludos y despedidas según el momento del día.
import { img, btn, box, group, card, raw, question, blanks, drag, match, sort, classify } from "../lib/blocks.mjs";

export default {
  lesson: "fd2feadf-da6f-42de-9cbb-c4ac3b760429",
  pages: [
    {
      id: "813ab691-1049-4425-ab28-aeceb8cd56c7",
      title: "¡Hola! Nos presentamos",
      description: "Conoce a Paula, a Martin y a Chica.",
      vocab: [
        ["llamarse", "a se numi", "to be called"],
        ["tener", "a avea", "to have"],
        ["trabajar", "a lucra", "to work"],
      ],
      rows: [
        [
          group([[img("paula", "Paula, la profesora, sonríe")], [raw({"type":"doc","content":[{"type":"paragraph","content":[{"text":"¡Hola!","type":"text","marks":[{"type":"bold"}]},{"text":" ","type":"text"}]},{"type":"paragraph","content":[{"text":"Me llamo","type":"text","marks":[{"type":"bold"}]},{"text":" Paula. ","type":"text"}]},{"type":"paragraph","content":[{"text":"Soy","type":"text","marks":[{"type":"bold"}]},{"text":" de Rumania. ","type":"text"}]},{"type":"paragraph","content":[{"text":"Tengo","type":"text","marks":[{"type":"bold"}]},{"text":" 31 años. ","type":"text"}]},{"type":"paragraph","content":[{"text":"Trabajo","type":"text","marks":[{"type":"bold"}]},{"text":" como profesora de español.","type":"text"}]},{"type":"paragraph","content":[{"text":"¡Encantada!","type":"text","marks":[{"type":"bold"}]}]}]})]]),
          group([[img("martin", "Martin, un chico con barba que sonríe")], [raw({"type":"doc","content":[{"type":"paragraph","content":[{"text":"¡Hola!","type":"text","marks":[{"type":"bold"}]},{"text":" ","type":"text"}]},{"type":"paragraph","content":[{"text":"Me llamo","type":"text","marks":[{"type":"bold"}]},{"text":" Martin.","type":"text"}]},{"type":"paragraph","content":[{"text":"Soy","type":"text","marks":[{"type":"bold"}]},{"text":" de Rumania.","type":"text"}]},{"type":"paragraph","content":[{"text":"Tengo","type":"text","marks":[{"type":"bold"}]},{"text":" 32 años.","type":"text"}]},{"type":"paragraph","content":[{"text":"Trabajo","type":"text","marks":[{"type":"bold"}]},{"text":" como informático.","type":"text"}]},{"type":"paragraph","content":[{"text":"¡Encantado!","type":"text","marks":[{"type":"bold"}]}]}]})]]),
          group([[img("chica", "Chica, una gata gris con ojos verdes")], [raw({"type":"doc","content":[{"type":"paragraph","content":[{"text":"¡Hola!","type":"text","marks":[{"type":"bold"}]},{"text":" ","type":"text"}]},{"type":"paragraph","content":[{"text":"Me llamo","type":"text","marks":[{"type":"bold"}]},{"text":" Chica.","type":"text"}]},{"type":"paragraph","content":[{"text":"Soy","type":"text","marks":[{"type":"bold"}]},{"text":" una gata de 6 años.","type":"text"}]},{"type":"paragraph","content":[{"text":"¡Encantada!","type":"text","marks":[{"type":"bold"}]}]}]})]]),
        ],
      ],
    },
    {
      id: "73ae7a7d-9cc3-4106-a4e3-e87982562557",
      title: "Saludos y despedidas",
      description: "¿Cómo saludamos en español?",
      vocab: [
        ["¡Hola!", "Bună!", "Hello!"],
        ["Buenos días", "Bună dimineața", "Good morning"],
        ["Buenas tardes", "Bună ziua", "Good afternoon"],
        ["Buenas noches", "Bună seara / Noapte bună", "Good evening / Good night"],
        ["¡Hasta luego!", "Pe mai târziu!", "See you later!"],
        ["¡Adiós!", "La revedere!", "Goodbye!"],
      ],
      rows: [
        [
          card({"img":"saludo-hola","alt":"Paula saluda con la mano y dice «¡Hola!»; Martin también saluda"}, "Para saludar a cualquier hora del día. Es el saludo más común.", { size: "LARGE" }),
          card({"img":"saludo-dias","alt":"Paula y Martin en la cocina con una taza de café; por la ventana sale el sol"}, "Por la mañana, hasta la hora de comer (más o menos las 14:00).", { color: "amber", size: "LARGE" }),
          card({"img":"saludo-tardes","alt":"Paula, la profesora, saluda a sus alumnos en clase y dice «¡Buenas tardes!»; por la ventana, el sol de la tarde"}, "Por la tarde, después de comer y hasta las 20:00 o 21:00.", { color: "red", size: "LARGE" }),
        ],
        [
          card({"img":"saludo-noches","alt":"Paula y Martin duermen en la cama; Chica, la gata, dice «¡Buenas noches!»"}, "Por la noche: para saludar y también para despedirse antes de dormir.", { color: "slate", size: "LARGE" }),
          card({"img":"saludo-luego","alt":"Paula sale por la puerta y dice «¡Hasta luego!» a Chica, la gata; en la pared, un reloj"}, "Para despedirse cuando vas a ver a la persona más tarde. ¡Se usa muchísimo!", { color: "green", size: "LARGE" }),
          card({"img":"saludo-adios","alt":"Paula y Martin se despiden con la mano y dicen «¡Adiós!»; al lado, una maleta y en el cielo, un avión"}, "Para despedirse, a cualquier hora del día.", { color: "blue", size: "LARGE" }),
        ],
      ],
    },
    {
      id: "01262b51-1d26-4af8-932e-736f5dc2da1a",
      title: "Pon el saludo en su dibujo",
      rows: [
        [
          group([[img("hola-q", "Paula y Martin se saludan con la mano")], [box("", { id: "b5" })]]),
          group([[img("manana-q", "Paula y Martin toman café por la mañana; por la ventana sale el sol")], [box("", { id: "b2" })]]),
          group([[img("tarde-q", "Paula saluda a sus alumnos en clase; por la ventana, el sol de la tarde")], [box("", { id: "b4" })]]),
          group([[img("noche-q", "Paula y Martin duermen; Chica, la gata, habla; por la ventana, la luna")], [box("", { id: "b1" })]]),
        ],
        [
          group([[img("hasta-luego-q", "Paula sale por la puerta y se despide de Chica; en la pared, un reloj")], [box("", { id: "b6" })]]),
          group([[img("adios-q", "Paula y Martin se despiden con la mano; al lado, una maleta y un avión")], [box("", { id: "b3" })]]),
          group([]),
          group([]),
        ],
        [
          group([[btn("Buenas noches"), btn("¡Hola!"), btn("¡Adiós!"), btn("Buenos días")], [btn("¡Hasta luego!"), btn("Buenas tardes")]]),
        ],
        [
          drag({ items: ["¡Hola!", "Buenos días", "Buenas tardes", "Buenas noches", "¡Hasta luego!", "¡Adiós!"], targets: [["b5", "¡Hola!"], ["b2", "Buenos días"], ["b4", "Buenas tardes"], ["b1", "Buenas noches"], ["b6", "¡Hasta luego!"], ["b3", "¡Adiós!"]], explanation: "¡Muy bien! Ya sabes saludar y despedirte en español." }),
        ],
      ],
    },
    {
      id: "a00df62c-209b-4416-a2ae-bd6fe6a1b720",
      title: "¿Qué hora es? ¿Qué dices?",
      description: "Mira la hora en cada dibujo y elige el saludo correcto.",
      rows: [
        [
          question({ answers: ["b7", "b8", "b9"], correct: "b7", explanation: "Por la mañana, hasta la hora de comer, decimos «Buenos días»." }),
          question({ answers: ["b1", "b2", "b3"], correct: "b2", explanation: "Por la tarde, después de comer y hasta las 20:00 o 21:00, decimos «Buenas tardes»." }),
          question({ answers: ["b4", "b5", "b6"], correct: "b6", explanation: "Por la noche, y antes de dormir, decimos «Buenas noches»." }),
        ],
        [
          group([[img("reloj-9", "Son las 9:00. Paula y Martin toman café en la cocina; por la ventana sale el sol")], [btn("Buenos días", { color: "blue", id: "b7" })], [btn("Buenas tardes", { color: "blue", id: "b8" })], [btn("Buenas noches", { color: "blue", id: "b9" })]]),
          group([[img("reloj-17", "Son las 17:00. Paula saluda a sus alumnos en clase")], [btn("Buenos días", { color: "blue", id: "b1" })], [btn("Buenas tardes", { color: "blue", id: "b2" })], [btn("Buenas noches", { color: "blue", id: "b3" })]]),
          group([[img("reloj-22", "Son las 22:00. Paula y Martin duermen; Chica, la gata, habla")], [btn("Buenos días", { color: "blue", id: "b4" })], [btn("Buenas tardes", { color: "blue", id: "b5" })], [btn("Buenas noches", { color: "blue", id: "b6" })]]),
        ],
      ],
    },
    {
      id: "55a013c7-405f-4d46-b98c-0e6a90702052",
      title: "¿Hasta luego o adiós?",
      description: "¿Vas a ver otra vez a la persona pronto?",
      rows: [
        [
          question({ prompt: "Paula va a la tienda. Vuelve en una hora. ¿Qué le dice a Chica?", answers: ["b3", "b4"], correct: "b3", explanation: "Paula vuelve pronto, así que dice «¡Hasta luego!»." }),
          question({ prompt: "Paula y Martin se van de viaje un mes. ¿Qué dicen?", answers: ["b1", "b2"], correct: "b2", explanation: "No van a ver a sus amigos en mucho tiempo, así que dicen «¡Adiós!»." }),
        ],
        [
          group([[img("hasta-luego-q", "Paula sale por la puerta y se despide de Chica; en la pared, un reloj")], [btn("¡Hasta luego!", { color: "green", id: "b3" }), btn("¡Adiós!", { color: "amber", id: "b4" })]]),
          group([[img("adios-q", "Paula y Martin se despiden con la mano; al lado, una maleta y un avión")], [btn("¡Hasta luego!", { color: "green", id: "b1" }), btn("¡Adiós!", { color: "amber", id: "b2" })]]),
        ],
      ],
    },
    {
      id: "5d317ad2-17b6-4454-b69b-7a30517ee74c",
      title: "¿Qué pregunta es?",
      description: "Haz clic en un dibujo y después en su pregunta.",
      rows: [
        [
          img("pregunta-anos", "Una tarta de cumpleaños con las velas 3 y 1"),
          img("pregunta-dondeeres", "Un globo terráqueo con una marca roja sobre Europa y un pasaporte"),
          img("pregunta-vives", "Una calle con casas y una marca roja de mapa sobre una de ellas"),
          img("pregunta-dedicas", "Paula, la profesora, delante de una pizarra"),
        ],
        [
          img("pregunta-llamas", "Paula saluda; al lado, una etiqueta que dice «Hola, me llamo Paula»"),
          img("pregunta-quetal", "Paula dice «¡Bien, gracias!» y una cara contenta"),
          group([]),
          group([]),
        ],
        [btn("¿Dónde vives?"), btn("¿Cómo te llamas?"), btn("¿Cuántos años tienes?")],
        [btn("¿Qué tal?"), btn("¿De dónde eres?"), btn("¿A qué te dedicas?")],
        [
          match({ pairs: [["pregunta-anos", "¿Cuántos años tienes?"], ["pregunta-dondeeres", "¿De dónde eres?"], ["pregunta-vives", "¿Dónde vives?"], ["pregunta-dedicas", "¿A qué te dedicas?"], ["pregunta-llamas", "¿Cómo te llamas?"], ["pregunta-quetal", "¿Qué tal?"]], explanation: "¡Perfecto! Ya conoces las preguntas para conocer a alguien." }),
        ],
      ],
    },
    {
      id: "e822be4d-4410-48ec-a2d6-b9969c5a83d9",
      title: "¿Qué responde Paula?",
      description: "Lee la pregunta y elige la respuesta de Paula.",
      rows: [
        [
          question({ prompt: "—¿Qué tal, Paula?", answers: ["¡Bien, gracias!", "b1", "b2"], correct: "¡Bien, gracias!", explanation: "A «¿Qué tal?» o «¿Cómo estás?» respondemos «Bien, gracias». ¡Y preguntamos «¿Y tú?»!" }),
          question({ prompt: "—¿Cuántos años tienes?", answers: ["b5", "Me llamo Paula.", "b6"], correct: "b6", explanation: "Para la edad usamos «tener»: «Tengo 31 años»." }),
          question({ prompt: "—¿De dónde eres?", answers: ["b3", "b4", "Soy profesora."], correct: "b4", explanation: "«¿De dónde eres?» pregunta por tu país: «Soy de Rumania». «Vivo en…» responde a «¿Dónde vives?»." }),
        ],
        [
          group([[img("bien-q", "Paula sonríe y habla; al lado, una cara contenta marcada, una cara normal y una cara triste")], [btn("¡Bien, gracias!", { color: "blue" })], [btn("Tengo 31 años.", { color: "blue", id: "b1" })], [btn("Soy de Rumania.", { color: "blue", id: "b2" })]]),
          group([[img("pregunta-anos", "Una tarta de cumpleaños con las velas 3 y 1")], [btn("Vivo en Bucarest.", { color: "blue", id: "b5" })], [btn("Me llamo Paula.", { color: "blue" })], [btn("Tengo 31 años.", { color: "blue", id: "b6" })]]),
          group([[img("pregunta-dondeeres", "Un globo terráqueo con una marca roja sobre Europa y un pasaporte")], [btn("Vivo en Bucarest.", { color: "blue", id: "b3" })], [btn("Soy de Rumania.", { color: "blue", id: "b4" })], [btn("Soy profesora.", { color: "blue" })]]),
        ],
      ],
    },
    {
      id: "736877fd-7056-4434-8d1c-eccc01767500",
      title: "Mira y responde",
      description: "Paula responde a tus preguntas. Escribe la palabra que falta.",
      rows: [
        [
          group([[img("pregunta-anos", "Una tarta de cumpleaños con las velas 3 y 1")], [box("Tengo ___ años.")]]),
          group([[img("pregunta-dondeeres", "Un globo terráqueo con una marca roja sobre Europa y un pasaporte")], [box("Soy de ___.")]]),
          group([[img("pregunta-vives", "Una calle de Bucarest con una marca roja de mapa sobre una casa")], [box("Vivo en ___.")]]),
        ],
        [
          group([[img("pregunta-dedicas", "Paula, la profesora, delante de una pizarra")], [box("Soy ___.")]]),
          group([[img("pregunta-llamas", "Paula saluda; al lado, una etiqueta con su nombre")], [box("Me llamo ___.")]]),
          group([]),
        ],
        [
          blanks({ blanks: [["Tengo ___ años.", "31", "treinta y uno"], ["Soy de ___.", "Rumania", "Rumanía"], ["Vivo en ___.", "Bucarest"], ["Soy ___.", "profesora", "profesora de español"], ["Me llamo ___.", "Paula"]], explanation: "¡Muy bien! Paula tiene 31 años, es de Rumania, vive en Bucarest y es profesora." }),
        ],
      ],
    },
    {
      id: "a87ca5f9-365a-4216-8030-1c39ceadede3",
      title: "Encuentra la pregunta",
      description: "Arrastra a cada respuesta de Paula su pregunta. ¡Cuidado: sobran preguntas!",
      slide: true,
      rows: [
        [
          group([[btn("¿Dónde vives?"), btn("¿Cómo te llamas?"), btn("¿Qué tal?"), btn("¿Cómo estás?")], [btn("¿A qué te dedicas?"), btn("¿De dónde eres?"), btn("¿Cuántos años tienes?")]]),
        ],
        [
          group([[img("pregunta-quetal", "Paula dice «¡Bien, gracias!» y una cara contenta")], [box("— ¡Bien, gracias!")]]),
          group([[img("pregunta-dondeeres", "Un globo terráqueo con una marca roja sobre Europa y un pasaporte")], [box("— Soy de Rumania.")]]),
          group([[img("pregunta-vives", "Una calle con casas y una marca roja de mapa sobre una de ellas")], [box("— Vivo en Bucarest.")]]),
        ],
        [
          group([[img("pregunta-dedicas", "Paula, la profesora, delante de una pizarra")], [box("— Soy profesora.")]]),
          group([[img("pregunta-llamas", "Paula saluda; al lado, una etiqueta con su nombre")], [box("— Me llamo Paula.")]]),
          group([]),
        ],
        [
          drag({ items: ["¿Qué tal?", "¿Cómo estás?", "¿De dónde eres?", "¿Dónde vives?", "¿A qué te dedicas?", "¿Cómo te llamas?", "¿Cuántos años tienes?"], targets: [["— ¡Bien, gracias!", "¿Qué tal?", "¿Cómo estás?"], ["— Soy de Rumania.", "¿De dónde eres?"], ["— Vivo en Bucarest.", "¿Dónde vives?"], ["— Soy profesora.", "¿A qué te dedicas?"], ["— Me llamo Paula.", "¿Cómo te llamas?"]], explanation: "¡Genial! «¿Qué tal?» y «¿Cómo estás?» se responden igual: «Bien, gracias»." }),
        ],
      ],
    },
    {
      id: "8fde9cd8-5ea1-48e7-88af-7dda742f586f",
      title: "¿Mañana, tarde o noche?",
      rows: [
        [
          sort({ prompt: "Ordena los saludos según la hora del día: de la mañana a la noche.", items: ["Buenos días", "Buenas tardes", "Buenas noches"], explanation: "Buenos días por la mañana, buenas tardes después de comer y buenas noches por la noche." }),
        ],
        [
          btn("Buenos días", { color: "amber" }),
          btn("Buenas tardes", { color: "red" }),
          btn("Buenas noches", { color: "slate" }),
        ],
      ],
    },
    {
      id: "63456e04-a6a3-4381-b728-1c2314e3c5db",
      title: "¿Saludo o despedida?",
      description: "Arrastra cada expresión a su grupo.",
      rows: [
        [group([["### Saludos"]], { id: "g1" }), group([["### Despedidas"]], { id: "g2" })],
        [
          btn("Hola", { color: "blue" }),
          btn("Adiós", { color: "blue" }),
          btn("Buenos días", { color: "blue" }),
          btn("Hasta luego", { color: "blue" }),
        ],
        [
          btn("Buenas tardes", { color: "blue" }),
          btn("Hasta mañana", { color: "blue" }),
          btn("¿Qué tal?", { color: "blue" }),
          btn("Chao", { color: "blue" }),
        ],
        [
          classify({ prompt: "¿Es un saludo o una despedida? Arrastra cada expresión a su grupo.", categories: [["g1", "Hola", "Buenos días", "Buenas tardes", "¿Qué tal?"], ["g2", "Adiós", "Hasta luego", "Hasta mañana", "Chao"]], explanation: "Con hola, buenos días, buenas tardes y ¿qué tal? saludamos; con adiós, hasta luego, hasta mañana y chao nos despedimos." }),
        ],
      ],
    },
  ],
};
