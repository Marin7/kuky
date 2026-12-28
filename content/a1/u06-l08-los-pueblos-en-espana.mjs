// A1 · Unidad 6 (Mi vida, mi ciudad) · Lección 8: Los pueblos en España — Cómo son los pueblos españoles.
import { slide, cards, pairs, ask, groups, gaps, write, order, errors } from "./u06-common.mjs";

export default {
  lesson: "0f1867a7-2003-46d8-a62f-680c422efd7d",
  pages: [
    slide("un-pueblo", "Un pueblo de España", [
      ["pueblo-frigiliana", "### Las casas\nLas casas son **blancas**."],
      ["lugar-plaza", "### La plaza\nEn el centro está **la plaza Mayor**."],
      ["vida-tranquilo", "### La vida\nLa vida es **tranquila**."],
    ], [["el pueblo", "satul, orășelul", "the village, small town"], ["blanco / blanca", "alb / albă", "white"], ["la plaza Mayor", "piața principală", "the main square"], ["son", "sunt", "they are"], ["la vida", "viața", "life"]]),
    cards("que-hay", "¿Qué hay en el pueblo?", [["lugar-iglesia", "la iglesia"], ["pueblo-cosa-ayuntamiento", "el ayuntamiento"], ["pueblo-cosa-fuente", "la fuente"], ["pueblo-cosa-castillo", "el castillo"], ["pueblo-cosa-molino", "el molino"], ["pueblo-cosa-puente", "el puente"], ["pueblo-cosa-fiesta", "la fiesta"]],
      [["el ayuntamiento", "primăria", "the town hall"], ["la fuente", "fântâna", "the fountain"], ["el castillo", "castelul", "the castle"], ["el molino", "moara", "the windmill"], ["el puente", "podul", "the bridge"], ["la fiesta", "sărbătoarea, petrecerea", "the festival, the party"]]),
    pairs("une", "Une el dibujo y la palabra", [["pueblo-cosa-puente", "el puente"], ["pueblo-cosa-fuente", "la fuente"], ["pueblo-cosa-molino", "el molino"], ["pueblo-cosa-castillo", "el castillo"], ["pueblo-cosa-ayuntamiento", "el ayuntamiento"], ["pueblo-cosa-fiesta", "la fiesta"]], "¡Atención! El puente, pero la fuente."),
    groups("un-o-una", "¿Un o una?", [["En el pueblo hay un…", null, "castillo", "molino", "puente", "ayuntamiento"], ["En el pueblo hay una…", null, "fuente", "iglesia", "plaza", "fiesta"]], "El puente → un puente. La fuente → una fuente."),
    cards("seis-pueblos", "Seis pueblos bonitos", [["pueblo-ronda", "Ronda: un puente muy alto"], ["pueblo-consuegra", "Consuegra: molinos y un castillo"], ["pueblo-cadaques", "Cadaqués: el mar y casas blancas"], ["pueblo-albarracin", "Albarracín: casas rojas en la montaña"], ["pueblo-santillana", "Santillana del Mar: casas de piedra"], ["pueblo-frigiliana", "Frigiliana: calles blancas con flores"]],
      [["bonito / bonita", "frumos / frumoasă", "pretty"], ["el mar", "marea", "the sea"], ["la montaña", "muntele", "the mountain"], ["la piedra", "piatra", "the stone"], ["la flor / las flores", "floarea / florile", "the flower / the flowers"], ["rojo / roja", "roșu / roșie", "red"]], "¿Cómo se llama?"),
    pairs("que-pueblo-es", "¿Qué pueblo es?", [["pueblo-consuegra", "Consuegra"], ["pueblo-cadaques", "Cadaqués"], ["pueblo-ronda", "Ronda"], ["pueblo-albarracin", "Albarracín"], ["pueblo-frigiliana", "Frigiliana"], ["pueblo-santillana", "Santillana del Mar"]], "¡Muy bien! ¿Sabes una cosa? En Santillana del Mar no hay mar: está cerca.", { vocab: [["¿Sabes una cosa?", "Știi ceva?", "Do you know something?"]] }),
    ask("mira-y-elige", "Mira y elige", [
      ["pueblo-consuegra", "En Consuegra hay…", ["molinos y un castillo", "una playa", "un puente muy alto"], "Son los molinos de La Mancha, la tierra de Don Quijote."],
      ["pueblo-cadaques", "Cadaqués está…", ["al lado del mar", "en el centro de Madrid", "lejos del mar"], "Hay barcos: Cadaqués está al lado del mar."],
      ["pueblo-albarracin", "Las casas de Albarracín son…", ["rojas", "blancas", "azules"], "Las casas son rojas, como la tierra."],
      ["pueblo-ronda", "En Ronda hay…", ["un puente muy alto", "molinos", "barcos"], "Es el Puente Nuevo: ¡98 metros!"],
    ], { vocab: [["la tierra", "pământul, ținutul", "the land, the soil"], ["azul / azules", "albastru / albaștri", "blue"], ["el barco", "barca, vaporul", "the boat"]] }),
    groups("mar-o-montana", "¿Pueblo o gran ciudad?", [["Es un pueblo", "vida-pueblo", "Frigiliana", "Cadaqués", "Consuegra", "Albarracín"], ["Es una gran ciudad", "vida-ciudad", "Madrid", "Barcelona", "Valencia", "Sevilla"]], "En España hay más de 8000 municipios: ¡muchos son pueblos pequeños!", { description: "Arrastra cada nombre a su grupo.", vocab: [["el municipio", "comuna, municipiul", "the municipality"], ["gran", "mare", "big"]] }),
    gaps("la-palabra", "La palabra que falta", [["pueblo-cosa-fuente", "En la plaza hay una ___.", "fuente"], ["pueblo-cosa-castillo", "El ___ es antiguo.", "castillo"], ["pueblo-frigiliana", "Las casas son ___.", "blancas"], ["pueblo-cosa-fiesta", "Hoy hay una ___ en el pueblo.", "fiesta"], ["vida-tranquilo", "La vida es muy ___.", "tranquila"], ["pueblo-cosa-puente", "Cruzo el río por el ___.", "puente"]], "La fuente, el castillo, las casas blancas… ¡qué pueblo!", { vocab: [["el río", "râul", "the river"], ["antiguo / antigua", "vechi / veche", "old"]] }),
    order("un-dia-en-ronda", "Un día en Ronda", "pueblo-ronda", ["A las nueve, desayuno en la plaza.", "A las once, visito el puente.", "A las dos, como en un restaurante.", "A las seis, paseo por el pueblo.", "A las diez, voy a la fiesta."], "Nueve, once, dos, seis y diez de la noche.", { description: "Ordena el día de Paula." }),
    write("escribe", "Escribe la palabra", [["pueblo-cosa-molino", "el ___", ["molino", "el molino"]], ["pueblo-cosa-puente", "el ___", ["puente", "el puente"]], ["pueblo-cosa-castillo", "el ___", ["castillo", "el castillo"]], ["pueblo-cosa-fuente", "la ___", ["fuente", "la fuente"]], ["lugar-iglesia", "la ___", ["iglesia", "la iglesia"]], ["pueblo-cosa-fiesta", "la ___", ["fiesta", "la fiesta"]]], "¡Perfecto! ¿Y tú? ¿Qué pueblo te gusta más?"),
    errors("que-esta-mal", ["pueblo-frigiliana", "pueblo-consuegra"], ["Las casas son blancas", "En Consuegra hay molinos", "Cadaqués está al lado del mar"], { "En la plaza hay un fuente": "En la plaza hay una fuente", "Ronda es en Andalucía": "Ronda está en Andalucía", "La castillo es antiguo": "El castillo es antiguo" }, "Una fuente, está en Andalucía y el castillo.", { vocab: [["Andalucía", "Andaluzia (în sudul Spaniei)", "Andalusia (southern Spain)"]] }),
  ],
};
