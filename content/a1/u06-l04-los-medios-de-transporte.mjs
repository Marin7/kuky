// A1 · Unidad 6 (Mi vida, mi ciudad) · Lección 4: Los medios de transporte — Tren, autobús, metro, avión: ¿cómo viajas?
import { slide, cards, pairs, ask, groups, gaps, write, order, errors } from "./u06-common.mjs";

export default {
  lesson: "e14fdb19-1278-41ad-afe7-91d6e8f5325c",
  pages: [
    slide("como-viajas", "¿Cómo viajas?", [
      ["transporte-tren", "### en tren\nPaula viaja **en** tren."],
      ["transporte-avion", "### en avión\nMartin viaja **en** avión."],
      ["transporte-pie", "### a pie\nMartin va **a** pie."],
    ], [["el transporte", "transportul", "transport"], ["en tren", "cu trenul", "by train"], ["en avión", "cu avionul", "by plane"], ["a pie", "pe jos", "on foot"], ["¿Cómo viajas?", "Cum călătorești?", "How do you travel?"]]),
    cards("en-la-ciudad", "En la ciudad", [["transporte-autobus", "el autobús"], ["transporte-metro", "el metro"], ["transporte-taxi", "el taxi"], ["transporte-tranvia", "el tranvía"], ["transporte-bici", "la bici"], ["transporte-moto", "la moto"]],
      [["el autobús", "autobuzul", "the bus"], ["el metro", "metroul", "the underground"], ["el taxi", "taxiul", "the taxi"], ["el tranvía", "tramvaiul", "the tram"], ["la bici", "bicicleta", "the bike"], ["la moto", "motocicleta", "the motorbike"]]),
    cards("de-viaje", "De viaje", [["transporte-tren", "el tren"], ["transporte-avion", "el avión"], ["transporte-barco", "el barco"], ["transporte-coche", "el coche"], ["viaje-billete", "el billete"]],
      [["el tren", "trenul", "the train"], ["el avión", "avionul", "the plane"], ["el barco", "vaporul", "the ship"], ["el coche", "mașina", "the car"], ["el billete", "biletul", "the ticket"]]),
    pairs("une", "Une el dibujo y la palabra", [["transporte-metro", "el metro"], ["transporte-barco", "el barco"], ["transporte-moto", "la moto"], ["transporte-autobus", "el autobús"], ["transporte-coche", "el coche"], ["transporte-tranvia", "el tranvía"], ["transporte-bici", "la bici"], ["transporte-tren", "el tren"]],
      "¡Atención! «La moto» termina en -o, pero es femenino."),
    groups("donde-va", "¿Por dónde va?", [["Por la calle", null, "transporte-autobus", "transporte-taxi", "transporte-moto", "transporte-coche"], ["Por el aire", null, "transporte-avion"], ["Por el agua", null, "transporte-barco"]], "El avión va por el aire y el barco va por el agua.",
      { description: "Arrastra cada dibujo a su grupo.", vocab: [["por la calle", "pe stradă", "along the street"], ["por el aire", "prin aer", "through the air"], ["por el agua", "pe apă", "on the water"]] }),
    pairs("lugares", "¿Dónde esperas?", [["viaje-aeropuerto", "Espero el avión en el aeropuerto."], ["cosa-estacion", "Espero el tren en la estación."], ["viaje-parada", "Espero el autobús en la parada."], ["viaje-puerto", "Espero el barco en el puerto."]], "Avión → aeropuerto. Tren → estación. Autobús → parada. Barco → puerto.",
      { vocab: [["esperar", "a aștepta", "to wait for"], ["el aeropuerto", "aeroportul", "the airport"], ["la estación", "gara", "the station"], ["la parada", "stația", "the stop"], ["el puerto", "portul", "the port"]] }),
    slide("el-verbo-ir", "El verbo ir", [
      [null, "### Uno\nyo **voy**\ntú **vas**\nél, ella **va**"],
      ["transporte-autobus", "**Voy** al museo **en** autobús."],
      [null, "### Más de uno\nnosotros **vamos**\nvosotros **vais**\nellos, ellas **van**"],
    ], [["ir", "a merge", "to go"], ["voy / vas / va", "merg / mergi / merge", "I go / you go / he, she goes"], ["vamos / vais / van", "mergem / mergeți / merg", "we / you (all) / they go"]]),
    gaps("la-forma", "¿Voy, vas o va?", [["persona-yo-q", "Yo ___ en metro.", "voy"], ["persona-tu-q", "Tú ___ en taxi.", "vas"], ["persona-ella-q", "Ella ___ en tren.", "va"], ["persona-nosotros-q", "Nosotros ___ en coche.", "vamos"], ["persona-vosotros-q", "Vosotros ___ a pie.", "vais"], ["persona-ellos-q", "Ellos ___ en avión.", "van"]],
      "Voy, vas, va, vamos, vais, van.", { description: "Mira la luz amarilla y arrastra el verbo." }),
    ask("mira-y-elige", "¿Cómo va?", [
      ["transporte-pie", "Martin va…", ["a pie", "en pie", "en bici"], "Sin vehículo: va a pie. ¡Con «a»!"],
      ["transporte-barco", "Paula va a Mallorca…", ["en barco", "a barco", "en metro"], "Mallorca está en el mar: va en barco."],
      ["transporte-metro", "Vamos al centro…", ["en metro", "en avión", "a metro"], "La M es del metro: vamos en metro."],
      ["viaje-parada", "Paula espera…", ["el autobús", "el avión", "el barco"], "Está en la parada: espera el autobús."],
    ]),
    order("rapido", "De lento a rápido", null, ["transporte-pie", "transporte-bici", "transporte-coche", "transporte-avion"], "A pie es muy lento. ¡El avión es el más rápido!", { description: "Ordena: primero, el más lento.", vocab: [["lento / lenta", "lent / lentă", "slow"], ["rápido / rápida", "rapid / rapidă", "fast"]] }),
    ask("panel", "En la estación", [
      [null, "### ¿A qué hora sale el tren a Madrid?", ["A las nueve y cuarto", "A las nueve y media", "A la una"], "9:15 son las nueve y cuarto."],
      [null, "### ¿Qué tren sale a la una?", ["El tren a Sevilla", "El tren a Bilbao", "El tren a Valencia"], "13:00 es la una de la tarde: el tren a Sevilla."],
    ], { top: "panel-trenes", description: "Mira el panel y elige.", vocab: [["sale", "pleacă", "it leaves"], ["el tren a Madrid", "trenul spre Madrid", "the train to Madrid"]] }),
    order("el-billete", "Un billete, por favor", "viaje-billete", ["— Buenos días. Un billete a Sevilla.", "— ¿Para hoy o para mañana?", "— Para hoy. ¿Cuánto cuesta?", "— Cuesta 45 euros.", "— ¿Y a qué hora sale el tren?", "— Sale a la una.", "— Gracias. ¡Adiós!"], "Un billete, el precio, la hora y… ¡buen viaje!",
      { vocab: [["por favor", "vă rog", "please"], ["para hoy", "pentru astăzi", "for today"], ["para mañana", "pentru mâine", "for tomorrow"]] }),
    write("escribe", "Escribe el transporte", [["transporte-tren", "Voy en ___.", ["tren"]], ["transporte-autobus", "Voy en ___.", ["autobús"]], ["transporte-coche", "Voy en ___.", ["coche"]], ["transporte-avion", "Voy en ___.", ["avión"]], ["transporte-barco", "Voy en ___.", ["barco"]], ["transporte-pie", "Voy a ___.", ["pie"]]],
      "Autobús y avión tienen acento. ¿Y tú? ¿Cómo vas al trabajo?"),
    errors("que-esta-mal", ["transporte-metro", "transporte-pie"], ["Vamos al museo en metro", "El avión es más rápido que el tren", "Espero el autobús en la parada"], { "Voy en pie": "Voy a pie", "Paula va con tren": "Paula va en tren", "Ellos va en coche": "Ellos van en coche" }, "A pie, en tren y ellos van."),
  ],
};
