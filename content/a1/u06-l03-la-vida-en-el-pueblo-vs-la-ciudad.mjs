// A1 · Unidad 6 (Mi vida, mi ciudad) · Lección 3: La vida en el pueblo vs. la ciudad — Comparamos la vida en el pueblo y en la ciudad.
import { slide, cards, pairs, ask, groups, gaps, write, order, errors } from "./u06-common.mjs";

export default {
  lesson: "a02c6bcf-b9b3-46a8-b10e-b16b5fe7cff0",
  pages: [
    slide("pueblo-o-ciudad", "¿Pueblo o ciudad?", [
      ["vida-pueblo", "### El pueblo\nEs pequeño y **tranquilo**."],
      ["vida-ciudad", "### La ciudad\nEs grande y **ruidosa**."],
    ], [["el pueblo", "satul, orășelul", "the village, small town"], ["la ciudad", "orașul", "the city"], ["tranquilo / tranquila", "liniștit / liniștită", "quiet"], ["ruidoso / ruidosa", "zgomotos / zgomotoasă", "noisy"], ["la vida", "viața", "life"]]),
    slide("mucho-poco", "Mucho y poco", [
      ["vida-trafico", "### mucho\nEn la ciudad hay **mucho** tráfico."],
      ["vida-mucha-gente", "### mucha\nEn la ciudad hay **mucha** gente."],
      ["vida-poca-gente", "### poca\nEn el pueblo hay **poca** gente."],
    ], [["mucho / mucha", "mult / multă", "a lot of"], ["poco / poca", "puțin / puțină", "little, not much"], ["el tráfico", "traficul", "the traffic"], ["la gente", "oamenii, lumea", "people"]]),
    cards("la-vida", "¿Cómo es la vida?", [["vida-ruido", "el ruido"], ["vida-trafico", "el tráfico"], ["vida-mucha-gente", "mucha gente"], ["vida-tranquilo", "Es tranquilo."], ["vida-naturaleza", "la naturaleza"], ["vida-poca-gente", "poca gente"]],
      [["el ruido", "zgomotul", "the noise"], ["la naturaleza", "natura", "nature"]]),
    pairs("une", "Une el dibujo y la palabra", [["vida-ruido", "el ruido"], ["vida-naturaleza", "la naturaleza"], ["vida-trafico", "el tráfico"], ["vida-mucha-gente", "mucha gente"], ["vida-poca-gente", "poca gente"], ["vida-tranquilo", "tranquilo"]], "¡Muy bien! «La gente» es una palabra en singular: mucha gente."),
    groups("donde-hay", "¿Dónde?", [["En el pueblo", "vida-pueblo", "mucha naturaleza", "poca gente", "poco ruido", "casas pequeñas"], ["En la ciudad", "vida-ciudad", "mucho tráfico", "mucha gente", "el metro", "edificios altos"]],
      "En el pueblo hay naturaleza; en la ciudad hay metro y mucho tráfico.", { vocab: [["el edificio", "clădirea", "the building"], ["el metro", "metroul", "the underground"]] }),
    groups("mucho-o-mucha", "¿Mucho o mucha?", [["mucho", null, "tráfico", "ruido", "trabajo", "sol"], ["mucha", null, "gente", "naturaleza", "música", "agua"]], "El tráfico → mucho tráfico. La gente → mucha gente. ¡Atención! Mucha agua.",
      { vocab: [["el trabajo", "munca", "work"], ["el sol", "soarele", "the sun"]] }),
    slide("mas-menos", "Comparamos", [
      ["vida-ciudad", "### más… que\nLa ciudad es **más** grande **que** el pueblo."],
      ["vida-pueblo", "### menos… que\nEl pueblo es **menos** ruidoso **que** la ciudad."],
    ], [["más… que", "mai… decât", "more… than"], ["menos… que", "mai puțin… decât", "less… than"], ["comparar", "a compara", "to compare"]]),
    ask("elige", "Mira y elige", [
      ["vida-pueblo", "El pueblo es…", ["más tranquilo que la ciudad", "más grande que la ciudad", "más ruidoso que la ciudad"], "En el pueblo hay poco ruido: es más tranquilo."],
      ["vida-ciudad", "En la ciudad hay…", ["más tráfico que en el pueblo", "menos gente que en el pueblo", "menos ruido que en el pueblo"], "¡Cuántos coches! Hay más tráfico."],
      ["vida-poca-gente", "En este lugar hay…", ["poca gente", "mucha gente", "mucho tráfico"], "Solo hay una mujer: poca gente."],
      ["vida-naturaleza", "Aquí hay…", ["mucha naturaleza", "mucho ruido", "poca agua"], "Montañas, árboles y flores: ¡mucha naturaleza!"],
    ], { vocab: [["solo", "doar", "only"]] }),
    ask("paula-y-martin", "¿Qué les gusta?", [
      ["paula", "**Paula:** «Me gusta pasear. No me gusta el ruido.»", ["Le gusta el pueblo.", "Le gusta el tráfico."], "Pasear y poco ruido: a Paula le gusta el pueblo."],
      ["martin", "**Martin:** «Me gustan los museos y el cine.»", ["Le gusta la ciudad.", "Le gusta el pueblo."], "Los museos y el cine están en la ciudad."],
    ], { description: "Lee y elige.", vocab: [["A Paula le gusta…", "Paulei îi place…", "Paula likes…"]] }),
    gaps("la-palabra", "La palabra que falta", [["vida-trafico", "Hay mucho ___.", "tráfico"], ["vida-mucha-gente", "Hay mucha ___.", "gente"], ["vida-tranquilo", "El pueblo es ___.", "tranquilo"], ["vida-ruido", "La ciudad es ___.", "ruidosa"], ["vida-ciudad", "La ciudad es ___ grande que el pueblo.", "más"], ["vida-pueblo", "El pueblo es ___ ruidoso que la ciudad.", "menos"]],
      "Mucho tráfico, mucha gente. Más grande, menos ruidoso."),
    order("donde-vives", "¿Dónde vives?", "tren-charla", ["— Hola. ¿Vives en la ciudad?", "— No, vivo en un pueblo.", "— ¿Y cómo es tu pueblo?", "— Es pequeño y muy tranquilo.", "— ¿Hay mucha gente?", "— No, hay poca gente. ¿Y tú?", "— Yo vivo en Bucarest. ¡Hay mucho ruido!"],
      "Primero, ¿dónde vives? Después, ¿cómo es?"),
    write("escribe", "Escribe la palabra", [["vida-pueblo", "Vivo en un ___.", ["pueblo"]], ["vida-ciudad", "Vivo en una ___.", ["ciudad"]], ["vida-ruido", "Hay mucho ___.", ["ruido"]], ["vida-mucha-gente", "Hay ___ gente.", ["mucha"]], ["vida-poca-gente", "Hay ___ gente.", ["poca"]], ["vida-tranquilo", "Aquí todo es muy ___.", ["tranquilo"]]],
      "¡Genial! ¿Y tú? ¿Vives en un pueblo o en una ciudad?", { vocab: [["todo", "totul", "everything"], ["muy", "foarte", "very"]] }),
    errors("que-esta-mal", ["vida-pueblo", "vida-ciudad"], ["En el pueblo hay poca gente", "La ciudad es más grande que el pueblo", "Hay mucha naturaleza"], { "Hay mucho gente": "Hay mucha gente", "El pueblo es más tranquilo de la ciudad": "El pueblo es más tranquilo que la ciudad", "En la ciudad es mucho tráfico": "En la ciudad hay mucho tráfico" },
      "Mucha gente, más tranquilo que… y hay mucho tráfico."),
  ],
};
