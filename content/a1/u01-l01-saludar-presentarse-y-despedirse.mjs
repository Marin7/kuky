// A1 · Unidad 1 (Somos familia) · Lección 1: Saludar, presentarse y despedirse — Saludos y despedidas según el momento del día.
import { img, btn, box, group, card, raw, question, blanks, drag, match, sort, classify, chat, scene } from "../lib/blocks.mjs";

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
          group([[img("paula", "Paula, la profesora, sonríe")], [raw({"type":"doc","content":[{"type":"paragraph","content":[{"text":"¡Hola!","type":"text","marks":[{"type":"bold"}]},{"text":" ","type":"text"}]},{"type":"paragraph","content":[{"text":"Me llamo","type":"text","marks":[{"type":"bold"}]},{"text":" Paula. ","type":"text"}]},{"type":"paragraph","content":[{"text":"Soy","type":"text","marks":[{"type":"bold"}]},{"text":" de Rumania. ","type":"text"}]},{"type":"paragraph","content":[{"text":"Tengo","type":"text","marks":[{"type":"bold"}]},{"text":" 31 años. ","type":"text"}]},{"type":"paragraph","content":[{"text":"Trabajo","type":"text","marks":[{"type":"bold"}]},{"text":" como profesora de español.","type":"text"}]},{"type":"paragraph","content":[{"text":"¡Encantada!","type":"text","marks":[{"type":"bold"}]}]}]}, { audio: "Presentación Paula" })]]),
          group([[img("martin", "Martin, un chico con barba que sonríe")], [raw({"type":"doc","content":[{"type":"paragraph","content":[{"text":"¡Hola!","type":"text","marks":[{"type":"bold"}]},{"text":" ","type":"text"}]},{"type":"paragraph","content":[{"text":"Me llamo","type":"text","marks":[{"type":"bold"}]},{"text":" Martin.","type":"text"}]},{"type":"paragraph","content":[{"text":"Soy","type":"text","marks":[{"type":"bold"}]},{"text":" de Rumania.","type":"text"}]},{"type":"paragraph","content":[{"text":"Tengo","type":"text","marks":[{"type":"bold"}]},{"text":" 32 años.","type":"text"}]},{"type":"paragraph","content":[{"text":"Trabajo","type":"text","marks":[{"type":"bold"}]},{"text":" como informático.","type":"text"}]},{"type":"paragraph","content":[{"text":"¡Encantado!","type":"text","marks":[{"type":"bold"}]}]}]})]]),
          group([[img("chica", "Chica, una gata gris con ojos verdes")], [raw({"type":"doc","content":[{"type":"paragraph","content":[{"text":"¡Hola!","type":"text","marks":[{"type":"bold"}]},{"text":" ","type":"text"}]},{"type":"paragraph","content":[{"text":"Me llamo","type":"text","marks":[{"type":"bold"}]},{"text":" Chica.","type":"text"}]},{"type":"paragraph","content":[{"text":"Soy","type":"text","marks":[{"type":"bold"}]},{"text":" una gata de 6 años.","type":"text"}]},{"type":"paragraph","content":[{"text":"¡Encantada!","type":"text","marks":[{"type":"bold"}]}]}]})]]),
        ],
      ],
    },
    {
      id: "73ae7a7d-9cc3-4106-a4e3-e87982562557",
      title: "Saludos y palabras mágicas",
      description: "Haz clic en las tarjetas.",
      vocab: [
        ["¡Hola!", "Bună!", "Hello!"],
        ["¡Buenos días!", "Bună dimineața", "Good morning"],
        ["¡Buenas tardes!", "Bună ziua", "Good afternoon"],
        ["¡Buenas noches!", "Bună seara / Noapte bună", "Good evening / Good night"],
        ["¿Qué tal?", "Ce mai faci?", "How are you?"],
        ["¡Encantado! / ¡Encantada!", "Încântat / Încântată", "Nice to meet you"],
        ["¡Hasta luego!", "Pe mai târziu!", "See you later!"],
        ["¡Adiós!", "La revedere!", "Goodbye!"],
        ["Por favor", "Te rog / Vă rog", "Please"],
        ["¡Gracias!", "Mulțumesc", "Thank you"],
        ["¡De nada!", "Cu plăcere", "You're welcome"],
      ],
      rows: [
        [
          card({"img":"dibujo-hola","alt":"Paula y Martin se saludan con la mano","label":"¡Hola!"}, "Para saludar a cualquier hora del día. Es el saludo más común.", { color: "pink-faded", audio: "Hola" }),
          card({"img":"dibujo-dias","alt":"Paula y Martin en la cocina con una taza de café; por la ventana sale el sol","label":"¡Buenos días!"}, "Por la mañana, hasta la hora de comer (más o menos las 14:00).", { color: "sky-faded", audio: "Buenos dias" }),
          card({"img":"dibujo-tardes","alt":"Paula, la profesora, saluda a sus alumnos en clase; por la ventana, el sol de la tarde","label":"¡Buenas tardes!"}, "Por la tarde, después de comer y hasta las 20:00 o 21:00.", { color: "orange-faded", audio: "Buenas tardes" }),
          card({"img":"dibujo-noches","alt":"Paula y Martin duermen en la cama; Chica, la gata, los mira; por la ventana, la luna","label":"¡Buenas noches!"}, "Por la noche: para saludar y también para despedirse antes de dormir.", { color: "slate-bright", audio: "Buenas noches" }),
        ],
        [
          card({"img":"dibujo-que-tal","alt":"Paula pregunta a Martin; en su bocadillo, una cara contenta, una normal y una triste","label":"¿Qué tal?"}, "Para preguntar cómo está la persona. Respuesta: «¡Bien, gracias!»", { color: "violet-faded" }),
          card({"img":"dibujo-encantado","alt":"Martin y una mujer se dan la mano por primera vez","label":"¡Encantado! / ¡Encantada!"}, "Para saludar a una persona nueva. Martin dice «Encantado» y Paula dice «Encantada».", { color: "amber-faded" }),
          card({"img":"dibujo-luego","alt":"Paula sale por la puerta y se despide de Chica, la gata; en la pared, un reloj","label":"¡Hasta luego!"}, "Para despedirse cuando vas a ver a la persona más tarde. ¡Se usa muchísimo!", { color: "green-faded", audio: "Hasta luego" }),
          card({"img":"dibujo-adios","alt":"Paula y Martin se despiden con la mano; al lado, una maleta y en el cielo, un avión","label":"¡Adiós!"}, "Para despedirse, a cualquier hora del día.", { color: "blue-faded", audio: "Adios" }),
        ],
        [
          card({ img: "dibujo-por-favor", alt: "Paula está en una cafetería y piensa en un café; a su lado, una camarera", label: "Por favor" }, "Para pedir algo con educación: «Un café, por favor».", { color: "yellow-faded" }),
          card({ img: "dibujo-gracias", alt: "Martin le da un regalo a Paula; Paula está muy contenta", label: "¡Gracias!" }, "Para dar las gracias: cuando una persona te da algo o te ayuda.", { color: "coral-faded" }),
          card({ img: "dibujo-de-nada", alt: "Paula tiene un regalo; Martin sonríe y dice que está todo bien", label: "¡De nada!" }, "La respuesta a «¡Gracias!».", { color: "turquoise-faded" }),
        ],
      ],
    },
    {
      id: "01262b51-1d26-4af8-932e-736f5dc2da1a",
      title: "Pon el saludo en su dibujo",
      rows: [
        [
          group([[img("dibujo-hola", "Paula y Martin se saludan con la mano")], [box("", { id: "hola" })]]),
          group([[img("dibujo-dias", "Paula y Martin toman café por la mañana; por la ventana sale el sol")], [box("", { id: "dias" })]]),
          group([[img("dibujo-tardes", "Paula saluda a sus alumnos en clase; por la ventana, el sol de la tarde")], [box("", { id: "tardes" })]]),
          group([[img("dibujo-noches", "Paula y Martin duermen; Chica, la gata, los mira; por la ventana, la luna")], [box("", { id: "noches" })]]),
        ],
        [
          group([[img("dibujo-que-tal", "Paula pregunta a Martin; en su bocadillo, una cara contenta, una normal y una triste")], [box("", { id: "que-tal" })]]),
          group([[img("dibujo-encantado", "Martin y una mujer se dan la mano por primera vez")], [box("", { id: "encantado" })]]),
          group([[img("dibujo-luego", "Paula sale por la puerta y se despide de Chica; en la pared, un reloj")], [box("", { id: "luego" })]]),
          group([[img("dibujo-adios", "Paula y Martin se despiden con la mano; al lado, una maleta y un avión")], [box("", { id: "adios" })]]),
        ],
        [
          group([[btn("¡Buenas noches!", { color: "slate-bright", audio: "Buenas noches" }), btn("¡Hola!", { color: "pink-faded", audio: "Hola" }), btn("¿Qué tal?", { color: "violet-faded" }), btn("¡Adiós!", { color: "blue-faded", audio: "Adios" })], [btn("¡Hasta luego!", { color: "green-faded", audio: "Hasta luego" }), btn("¡Buenos días!", { color: "sky-faded", audio: "Buenos dias" }), btn("¡Encantado! / ¡Encantada!", { color: "amber-faded" }), btn("¡Buenas tardes!", { color: "orange-faded", audio: "Buenas tardes" })]]),
        ],
        [
          drag({ instant: true, items: ["¡Hola!", "¡Buenos días!", "¡Buenas tardes!", "¡Buenas noches!", "¿Qué tal?", "¡Encantado! / ¡Encantada!", "¡Hasta luego!", "¡Adiós!"], targets: [["hola", "¡Hola!"], ["dias", "¡Buenos días!"], ["tardes", "¡Buenas tardes!"], ["noches", "¡Buenas noches!"], ["que-tal", "¿Qué tal?"], ["encantado", "¡Encantado! / ¡Encantada!"], ["luego", "¡Hasta luego!"], ["adios", "¡Adiós!"]], explanation: "¡Muy bien! Ya sabes saludar y despedirte en español." }),
        ],
      ],
    },
    {
      id: "a00df62c-209b-4416-a2ae-bd6fe6a1b720",
      title: "¿Qué hora es? ¿Qué dices?",
      description: "Mira la hora en cada dibujo y elige el saludo correcto.",
      rows: [
        [
          question({ soundOnCorrect: true, answers: ["b7", "b8", "b9"], correct: "b7", explanation: "Por la mañana, hasta la hora de comer, decimos «Buenos días»." }),
          question({ soundOnCorrect: true, answers: ["b1", "b2", "b3"], correct: "b2", explanation: "Por la tarde, después de comer y hasta las 20:00 o 21:00, decimos «Buenas tardes»." }),
          question({ soundOnCorrect: true, answers: ["b4", "b5", "b6"], correct: "b6", explanation: "Por la noche, y antes de dormir, decimos «Buenas noches»." }),
        ],
        [
          group([[img("reloj-9", "Son las 9:00. Paula y Martin toman café en la cocina; por la ventana sale el sol")], [btn("Buenos días", { color: "sky-faded", id: "b7", audio: "Buenos dias" })], [btn("Buenas tardes", { color: "orange-faded", id: "b8", audio: "Buenas tardes" })], [btn("Buenas noches", { color: "slate-bright", id: "b9", audio: "Buenas noches" })]]),
          group([[img("reloj-17", "Son las 17:00. Paula saluda a sus alumnos en clase")], [btn("Buenos días", { color: "sky-faded", id: "b1", audio: "Buenos dias" })], [btn("Buenas tardes", { color: "orange-faded", id: "b2", audio: "Buenas tardes" })], [btn("Buenas noches", { color: "slate-bright", id: "b3", audio: "Buenas noches" })]]),
          group([[img("reloj-22", "Son las 22:00. Paula y Martin duermen; Chica, la gata, habla")], [btn("Buenos días", { color: "sky-faded", id: "b4", audio: "Buenos dias" })], [btn("Buenas tardes", { color: "orange-faded", id: "b5", audio: "Buenas tardes" })], [btn("Buenas noches", { color: "slate-bright", id: "b6", audio: "Buenas noches" })]]),
        ],
      ],
    },
    {
      id: "55a013c7-405f-4d46-b98c-0e6a90702052",
      title: "¿Hasta luego o adiós?",
      description: "¿Vas a ver otra vez a la persona pronto?",
      rows: [
        [
          question({ soundOnCorrect: true, prompt: "Paula va a la tienda. Vuelve en una hora. ¿Qué le dice a Chica?", answers: ["b3", "b4"], correct: "b3", explanation: "Paula vuelve pronto, así que dice «¡Hasta luego!»." }),
          question({ soundOnCorrect: true, prompt: "Paula y Martin se van de viaje un mes. ¿Qué dicen?", answers: ["b1", "b2"], correct: "b2", explanation: "No van a ver a sus amigos en mucho tiempo, así que dicen «¡Adiós!»." }),
        ],
        [
          group([[img("hasta-luego-q", "Paula sale por la puerta y se despide de Chica; en la pared, un reloj")], [btn("¡Hasta luego!", { color: "green-faded", id: "b3", audio: "Hasta luego" }), btn("¡Adiós!", { color: "blue-faded", id: "b4", audio: "Adios" })]]),
          group([[img("adios-q", "Paula y Martin se despiden con la mano; al lado, una maleta y un avión")], [btn("¡Hasta luego!", { color: "green-faded", id: "b1", audio: "Hasta luego" }), btn("¡Adiós!", { color: "blue-faded", id: "b2", audio: "Adios" })]]),
        ],
      ],
    },
    {
      id: "5d317ad2-17b6-4454-b69b-7a30517ee74c",
      title: "¿Qué pregunta es?",
      description: "Haz clic en un dibujo y después en su pregunta.",
      rows: [
        [
          group([[img("pregunta-anos", "Una tarta de cumpleaños con las velas 3 y 1")]]),
          group([[img("pregunta-dondeeres", "Un globo terráqueo con una marca roja sobre Europa y un pasaporte")]]),
          group([[img("pregunta-vives", "Una calle con casas y una marca roja de mapa sobre una de ellas")]]),
          group([[img("pregunta-dedicas", "Paula, la profesora, delante de una pizarra")]]),
        ],
        [
          group([]),
          group([[img("pregunta-llamas", "Paula saluda; al lado, una etiqueta que dice «Hola, me llamo Paula»")]]),
          group([[img("pregunta-quetal", "Paula dice «¡Bien, gracias!» y una cara contenta")]]),
          group([]),
        ],
        [
          group([[btn("¿Dónde vives?", { color: "green-faded" }), btn("¿Qué hora es?", { color: "slate-faded" }), btn("¿Cómo te llamas?", { color: "pink-faded" })], [btn("¿Tienes una gata?", { color: "turquoise-faded" }), btn("¿Cuántos años tienes?", { color: "orange-faded" }), btn("¿Qué tal?", { color: "yellow-faded" })], [btn("¿De dónde eres?", { color: "sky-faded" }), btn("¿A qué te dedicas?", { color: "violet-faded" }), btn("¿Cómo se llama la gata?", { color: "coral-faded" })]]),
        ],
        [
          match({ pairs: [["pregunta-anos", "¿Cuántos años tienes?"], ["pregunta-dondeeres", "¿De dónde eres?"], ["pregunta-vives", "¿Dónde vives?"], ["pregunta-dedicas", "¿A qué te dedicas?"], ["pregunta-llamas", "¿Cómo te llamas?"], ["pregunta-quetal", "¿Qué tal?"]], extra: ["¿Qué hora es?", "¿Tienes una gata?", "¿Cómo se llama la gata?"], explanation: "¡Perfecto! Ya conoces las preguntas para conocer a alguien." }),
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
          group([[img("bien-q", "Paula sonríe y habla; al lado, una cara contenta marcada, una cara normal y una cara triste")], [btn("¡Bien, gracias!", { color: "yellow-faded" })], [btn("Tengo 31 años.", { color: "orange-faded", id: "b1" })], [btn("Soy de Rumania.", { color: "sky-faded", id: "b2" })]]),
          group([[img("pregunta-anos", "Una tarta de cumpleaños con las velas 3 y 1")], [btn("Vivo en Bucarest.", { color: "green-faded", id: "b5" })], [btn("Me llamo Paula.", { color: "pink-faded" })], [btn("Tengo 31 años.", { color: "orange-faded", id: "b6" })]]),
          group([[img("pregunta-dondeeres", "Un globo terráqueo con una marca roja sobre Europa y un pasaporte")], [btn("Vivo en Bucarest.", { color: "green-faded", id: "b3" })], [btn("Soy de Rumania.", { color: "sky-faded", id: "b4" })], [btn("Soy profesora.", { color: "violet-faded" })]]),
        ],
      ],
    },
    {
      id: "a87ca5f9-365a-4216-8030-1c39ceadede3",
      title: "Encuentra la pregunta",
      description: "Arrastra a cada respuesta de Paula su pregunta. ¡Cuidado: sobran preguntas!",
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
          sort({ arrows: true, prompt: "Ordena los saludos según la hora del día: de la mañana a la noche.", items: ["Buenos días", "Buenas tardes", "Buenas noches"], explanation: "Buenos días por la mañana, buenas tardes después de comer y buenas noches por la noche." }),
        ],
        [
          group([[img("momento-manana", "Un pueblo por la mañana: sale el sol y el reloj marca las nueve")]]),
          group([[img("momento-tarde", "El mismo pueblo por la tarde: el cielo es naranja y el reloj marca las cinco")]]),
          group([[img("momento-noche", "El mismo pueblo por la noche: hay luna y estrellas y el reloj marca las diez")]]),
        ],
        [
          group([[btn("Buenos días", { color: "amber", audio: "Buenos dias" }), btn("Buenas tardes", { color: "red", audio: "Buenas tardes" }), btn("Buenas noches", { color: "slate", audio: "Buenas noches" })]]),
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
          btn("Hola", { color: "pink-faded", audio: "Hola" }),
          btn("Adiós", { color: "blue-faded", audio: "Adios" }),
          btn("Buenos días", { color: "sky-faded", audio: "Buenos dias" }),
          btn("Hasta luego", { color: "green-faded", audio: "Hasta luego" }),
        ],
        [
          btn("Buenas tardes", { color: "orange-faded", audio: "Buenas tardes" }),
          btn("Hasta mañana", { color: "turquoise-faded" }),
          btn("¿Qué tal?", { color: "yellow-faded" }),
          btn("Chao", { color: "violet-faded" }),
        ],
        [
          classify({ categories: [["g1", "Hola", "Buenos días", "Buenas tardes", "¿Qué tal?"], ["g2", "Adiós", "Hasta luego", "Hasta mañana", "Chao"]] }),
        ],
      ],
    },
    {
      key: "escucha-y-escribe",
      title: "Escucha y escribe",
      description: "Escucha y escribe el saludo.",
      rows: [
        [
          box("1", { id: "oye-hola", audio: "Hola" }),
          box("2", { id: "oye-dias", audio: "Buenos dias" }),
          box("3", { id: "oye-tardes", audio: "Buenas tardes" }),
        ],
        [
          box("4", { id: "oye-noches", audio: "Buenas noches" }),
          box("5", { id: "oye-luego", audio: "Hasta luego" }),
          box("6", { id: "oye-adios", audio: "Adios" }),
        ],
        [
          blanks({
            blanks: [
              ["oye-hola", "Hola", "¡Hola!", "Hola!"],
              ["oye-dias", "Buenos días", "¡Buenos días!", "Buenos días!", "Buenos dias", "¡Buenos dias!", "Buenos dias!"],
              ["oye-tardes", "Buenas tardes", "¡Buenas tardes!", "Buenas tardes!"],
              ["oye-noches", "Buenas noches", "¡Buenas noches!", "Buenas noches!"],
              ["oye-luego", "Hasta luego", "¡Hasta luego!", "Hasta luego!"],
              ["oye-adios", "Adiós", "¡Adiós!", "Adiós!", "Adios", "¡Adios!", "Adios!"],
            ],
            explanation: "¡Muy bien! Ya entiendes y escribes los saludos.",
          }),
        ],
      ],
    },
    {
      key: "ordena-conversacion",
      title: "Ordena la conversación",
      description: "Paula y Martin hablan. Ordena los dibujos.",
      vocab: [["¿Y tú?", "Și tu?", "And you?"]],
      rows: [
        [
          sort({ items: ["charla-hola", "charla-llamas", "charla-paula", "charla-martin", "charla-encantada", "charla-encantado"], explanation: "¡Muy bien! Saludas, preguntas el nombre y dices «Encantado» o «Encantada»." }),
        ],
        [
          img("charla-hola", "Paula dice: «¡Hola!»", { audio: "Hola" }),
          img("charla-llamas", "Martin pregunta: «¿Cómo te llamas?»"),
          img("charla-paula", "Paula dice: «Me llamo Paula. ¿Y tú?»"),
        ],
        [
          img("charla-martin", "Martin dice: «Me llamo Martin.»"),
          img("charla-encantada", "Paula dice: «¡Encantada!»"),
          img("charla-encantado", "Martin dice: «¡Encantado!»"),
        ],
      ],
    },
    {
      key: "mensajes-de-paula",
      title: "Mensajes de Paula",
      description: "Paula te escribe. Responde.",
      vocab: [["el mensaje", "mesajul", "message"], ["responder", "a răspunde", "to reply"]],
      rows: [
        [
          chat({
            contact: "Paula",
            messages: [
              { audio: "Hola", options: ["¡Adiós!", "¡Hola!", "¡De nada!"], correct: "¡Hola!" },
              { text: "¿Cómo te llamas?", answers: ["Me llamo Martin", "Me llamo…", "Soy Martin", "Soy Martin."] },
              { text: "¡Encantada! Me llamo Paula.", options: ["¡Encantado! / ¡Encantada!", "Por favor", "¡Buenas noches!"], correct: "¡Encantado! / ¡Encantada!" },
              { text: "¿Qué tal?", options: ["Tengo 32 años.", "Soy de Rumanía.", "¡Bien, gracias!"], correct: "¡Bien, gracias!" },
              { text: "¿De dónde eres?", answers: ["Soy de Rumanía", "Soy de {país}"] },
              { text: "¿A qué te dedicas?", options: ["Vivo en Bucarest.", "Soy informático.", "Me llamo Martin."], correct: "Soy informático." },
              { audio: "Hasta luego", answers: ["Hasta luego", "¡Hasta luego!", "Hasta luego.", "Adiós", "¡Adiós!"] },
            ],
            explanation: "¡Muy bien! Ya puedes hablar con una persona nueva en español.",
          }),
        ],
      ],
    },
    {
      key: "cara-a-cara-martin",
      title: "Cara a cara con Martin",
      description: "Son las 17:00. Habla con Martin.",
      rows: [
        [
          scene({
            character: "Martin",
            messages: [
              { text: "¡Buenas tardes!", options: ["¡Buenas noches!", "¡Buenas tardes!", "¡Adiós!"], correct: "¡Buenas tardes!" },
              { text: "Me llamo Martin. ¿Y tú?", answers: ["Me llamo Ana", "Me llamo…", "Soy…"] },
              { text: "¡Encantado!", options: ["¡Encantado! / ¡Encantada!", "¡De nada!", "¡Hasta luego!"], correct: "¡Encantado! / ¡Encantada!" },
              { text: "Tengo 32 años. ¿Y tú?", options: ["Soy 20 años.", "Me llamo 20 años.", "Tengo 20 años."], correct: "Tengo 20 años." },
              { text: "Vivo en Bucarest. ¿Dónde vives?", answers: ["Vivo en Bucarest", "Vivo en…"] },
              { text: "Tengo una gata. Se llama Chica." },
              { text: "¡Hasta luego!", options: ["¿Qué tal?", "¡Hasta luego!", "¡Hola!"], correct: "¡Hasta luego!" },
            ],
            explanation: "¡Genial! Para la edad usamos «tener»: «Tengo 20 años».",
          }),
        ],
      ],
    },
  ],
};
