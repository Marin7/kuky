// A1 · Unidad 6 (Mi vida, mi ciudad) · Lección 7: Ciudades de España/Hispanoamérica — Ciudades conocidas de España e Hispanoamérica.
import { slide, cards, pairs, ask, groups, gaps, write, order, errors } from "./u06-common.mjs";

export default {
  lesson: "5c4fd5d2-cb3b-4297-b92b-9847aba88471",
  pages: [
    slide("dos-capitales", "Dos ciudades, dos países", [
      ["ciudad-madrid", "### Madrid\nEs la capital de **España**."],
      ["ciudad-mexico", "### Ciudad de México\nEs la capital de **México**."],
    ], [["la capital", "capitala", "the capital"], ["el país", "țara", "the country"], ["Hispanoamérica", "America Hispanică", "Spanish America"]]),
    cards("espana", "Ciudades de España", [["ciudad-madrid", "Madrid: la Puerta de Alcalá"], ["ciudad-barcelona", "Barcelona: la Sagrada Familia"], ["ciudad-sevilla", "Sevilla: la Giralda"], ["ciudad-valencia", "Valencia: la Ciudad de las Artes"], ["ciudad-granada", "Granada: la Alhambra"], ["ciudad-bilbao", "Bilbao: el museo Guggenheim"]],
      [["la puerta", "poarta, ușa", "the gate, the door"], ["la torre", "turnul", "the tower"], ["el palacio", "palatul", "the palace"], ["el museo", "muzeul", "the museum"]], "¿Qué ciudad es?"),
    cards("hispanoamerica", "Ciudades de Hispanoamérica", [["ciudad-mexico", "Ciudad de México: el Ángel"], ["ciudad-buenos-aires", "Buenos Aires, Argentina: el Obelisco"], ["ciudad-cartagena", "Cartagena, Colombia: casas de colores"], ["hispano-cuba", "La Habana, Cuba: coches antiguos"]],
      [["el ángel", "îngerul", "the angel"], ["el obelisco", "obeliscul", "the obelisk"], ["de colores", "colorate", "colourful"], ["antiguo / antigua", "vechi / veche", "old"]], "¿Qué ciudad es?"),
    pairs("une-espana", "¿Qué ciudad es? España", [["ciudad-granada", "Granada"], ["ciudad-barcelona", "Barcelona"], ["ciudad-madrid", "Madrid"], ["ciudad-valencia", "Valencia"], ["ciudad-sevilla", "Sevilla"], ["ciudad-bilbao", "Bilbao"]], "La Alhambra está en Granada y la Giralda está en Sevilla."),
    pairs("une-america", "¿Qué ciudad es? Hispanoamérica", [["ciudad-buenos-aires", "Buenos Aires"], ["hispano-cuba", "La Habana"], ["ciudad-mexico", "Ciudad de México"], ["ciudad-cartagena", "Cartagena"]], "El Obelisco está en Buenos Aires, la capital de Argentina."),
    groups("donde-estan", "¿España o Hispanoamérica?", [["España", null, "Madrid", "Sevilla", "Bilbao", "Granada", "Valencia"], ["Hispanoamérica", null, "Buenos Aires", "La Habana", "Ciudad de México", "Cartagena de Indias", "Lima"]], "En España también hay una ciudad que se llama Cartagena. La de Colombia es Cartagena de Indias.",
      { description: "Arrastra cada ciudad a su grupo.", vocab: [["Lima", "Lima (capitala Perului)", "Lima (capital of Peru)"]] }),
    ask("que-hay", "¿Qué hay en la ciudad?", [
      ["ciudad-barcelona", "En Barcelona hay…", ["una iglesia muy alta", "un castillo", "montañas con nieve"], "Es la Sagrada Familia, de Antoni Gaudí."],
      ["ciudad-granada", "En Granada hay…", ["un palacio rojo", "un obelisco", "una playa"], "La Alhambra es un palacio rojo, cerca de Sierra Nevada."],
      ["ciudad-sevilla", "En Sevilla hay…", ["una torre y naranjas", "un museo de metal", "coches antiguos"], "La torre es la Giralda. ¡Y hay naranjas en la calle!"],
      ["ciudad-bilbao", "En Bilbao hay…", ["un museo de metal", "un palacio rojo", "casas de colores"], "Es el Guggenheim, un museo de arte."],
    ], { vocab: [["la nieve", "zăpada", "the snow"], ["el arte", "arta", "art"], ["la naranja", "portocala", "the orange"]] }),
    gaps("es-esta-hay", "¿Es, está o hay?", [["ciudad-madrid", "Madrid ___ de España.", "es la capital"], ["ciudad-barcelona", "La Sagrada Familia ___ Barcelona.", "está en"], ["ciudad-cartagena", "En Cartagena ___ de colores.", "hay casas"], ["ciudad-sevilla", "La Giralda ___.", "es una torre"]], "Es + ¿qué?, está en + lugar, hay + cosas.", { description: "Arrastra las palabras a su frase." }),
    pairs("quien-habla", "¿En qué ciudad estás?", [["Veo el Obelisco.", "Buenos Aires"], ["Estoy en la Giralda.", "Sevilla"], ["Visito la Alhambra.", "Granada"], ["Paseo por la Puerta de Alcalá.", "Madrid"], ["Veo la Sagrada Familia.", "Barcelona"]], "¡Qué viaje! Buenos Aires, Sevilla, Granada, Madrid y Barcelona.", { description: "Une la frase y la ciudad.", vocab: [["visito", "vizitez", "I visit"], ["veo", "văd", "I see"]] }),
    order("el-viaje", "El viaje de Martin", "transporte-tren", ["Primero, voy a Madrid en avión.", "Visito la Puerta de Alcalá.", "Después, voy a Sevilla en tren.", "En Sevilla veo la Giralda.", "Al final, voy a Granada en autobús."], "Madrid, Sevilla y Granada: tres ciudades.", { description: "Ordena el viaje: Madrid, Sevilla, Granada.", vocab: [["al final", "la final", "at the end"]] }),
    write("escribe", "Escribe la ciudad", [["ciudad-madrid", "La capital de España es ___.", ["Madrid"]], ["ciudad-barcelona", "La Sagrada Familia está en ___.", ["Barcelona"]], ["ciudad-granada", "La Alhambra está en ___.", ["Granada"]], ["ciudad-buenos-aires", "La capital de Argentina es ___.", ["Buenos Aires"]], ["hispano-cuba", "La capital de Cuba es ___.", ["La Habana", "Habana"]], ["ciudad-sevilla", "La Giralda está en ___.", ["Sevilla"]]], "¡Muy bien! ¿Y tú? ¿Qué ciudad quieres visitar?", { description: "Mira el dibujo y escribe la ciudad.", vocab: [["quieres visitar", "vrei să vizitezi", "you want to visit"]] }),
    errors("que-esta-mal", ["ciudad-madrid", "ciudad-valencia"], ["Madrid es la capital de España", "En Barcelona hay una playa", "Buenos Aires está en Argentina"], { "La Alhambra es en Granada": "La Alhambra está en Granada", "Sevilla está una ciudad": "Sevilla es una ciudad", "La Habana está en México": "La Habana está en Cuba" }, "Está en Granada, es una ciudad… ¡y La Habana está en Cuba!"),
  ],
};
