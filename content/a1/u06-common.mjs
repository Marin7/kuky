// Unit 6: alt texts of its pictures (they never name the answer) and builders for the usual page layouts.
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

export const ALT = {
  "calle-martin": "Una calle con tres edificios y tres coches blancos",
  "lugar-plaza": "Un espacio abierto con casas y agua en el centro", "lugar-parque": "Árboles, flores y un banco para sentarse", "lugar-calle": "Casas a los dos lados y coches en el centro", "lugar-mercado": "Dos mesas con fruta en la calle",
  "lugar-supermercado": "Una tienda muy grande con un carro de comida", "lugar-farmacia": "Una tienda con una cruz verde", "lugar-hospital": "Un edificio blanco con una cruz roja y una ambulancia", "lugar-banco": "Un edificio con columnas y el símbolo del euro",
  "lugar-restaurante": "Un edificio con una paella en la ventana", "lugar-iglesia": "Un edificio con una torre y una campana", "lugar-biblioteca": "Una sala con muchos libros y una mesa", "lugar-escuela": "Un edificio con un reloj y dos niños", "lugar-panaderia": "Una tienda con pan en la ventana",
  "vida-pueblo": "Pocas casas, una torre, árboles y Chica", "vida-ciudad": "Edificios altos, un autobús y coches", "vida-ruido": "Dos coches y rayos naranjas", "vida-tranquilo": "Paula y Chica descansan al lado de un árbol", "vida-trafico": "Una calle con muchos coches",
  "vida-naturaleza": "Montañas, árboles, flores y agua", "vida-mucha-gente": "Nueve personas en una calle", "vida-poca-gente": "Una mujer mayor y dos casas",
  "transporte-tren": "Un vehículo blanco y rojo en las vías", "transporte-autobus": "Un vehículo rojo y largo en la calle", "transporte-metro": "Un vehículo en un túnel con una M", "transporte-avion": "Un vehículo en el cielo", "transporte-coche": "Un vehículo rojo con cuatro ruedas",
  "transporte-bici": "Un vehículo con dos ruedas, sin motor", "transporte-taxi": "Un vehículo blanco con una luz verde", "transporte-barco": "Un vehículo grande en el mar", "transporte-moto": "Un vehículo azul con dos ruedas y motor", "transporte-tranvia": "Un vehículo verde en la calle, con un cable arriba", "transporte-pie": "Martin en la calle, sin vehículo",
  "viaje-parada": "Paula espera en la calle, al lado de una señal azul", "viaje-aeropuerto": "Un edificio, una torre y dos aviones", "viaje-puerto": "Un barco, el mar y una torre con luz", "viaje-billete": "Un papel con el dibujo de un tren",
  "ubicacion-cerca": "Martin y un hotel: poca distancia", "ubicacion-lejos": "Martin y un hotel: mucha distancia", "ubicacion-derecha": "Martin y una flecha verde", "ubicacion-izquierda": "Martin y una flecha naranja", "ubicacion-direccion": "Una puerta, el número 12 y un cartel: Calle Mayor", "ubicacion-pregunta": "Paula, con un mapa, pregunta a una mujer mayor",
  "posicion-al-lado": "Una maleta y Chica, juntas", "posicion-delante": "Primero, Chica; después, la maleta", "posicion-detras": "Primero, la maleta; después, Chica", "posicion-entre": "Una maleta roja, Chica y una maleta azul", "posicion-encima": "Chica arriba y la mesa abajo", "posicion-debajo": "La mesa arriba y Chica abajo", "posicion-enfrente": "Un hotel, una calle y una casa",
  "giro-recto": "Calles y una flecha roja: arriba", "giro-derecha": "Calles y una flecha roja: arriba y al lado del 3 en un reloj", "giro-izquierda": "Calles y una flecha roja: arriba y al lado del 9 en un reloj", "giro-cruzar": "Una flecha roja de un lado de la calle al otro", "giro-primera": "Dos calles; la flecha roja va por la calle de abajo", "giro-segunda": "Dos calles; la flecha roja va por la calle de arriba",
  "plano-ciudad": "Un mapa. Arriba: hotel y estación. En el centro: museo, banco, café, farmacia y cine. Abajo: parque y supermercado", "plano-ruta-hotel": "El mapa con una flecha roja hasta el hotel", "plano-ruta-cine": "El mapa con una flecha roja hasta el cine", "plano-ruta-estacion": "El mapa con una flecha roja hasta la estación",
  "ciudad-madrid": "Una puerta de piedra muy grande con cinco arcos", "ciudad-barcelona": "Una iglesia muy alta con cinco torres", "ciudad-sevilla": "Una torre y árboles con naranjas", "ciudad-valencia": "Un edificio blanco, como un ojo, en el agua", "ciudad-granada": "Un palacio rojo y montañas con nieve", "ciudad-bilbao": "Un museo de metal al lado del agua",
  "ciudad-mexico": "Una columna alta con un ángel de oro", "ciudad-buenos-aires": "Un monumento blanco, muy alto, en el centro de la calle", "ciudad-cartagena": "Cuatro casas de colores con flores", "hispano-cuba": "Un coche antiguo de color rosa y una palmera",
  "pueblo-ronda": "Un puente muy alto entre dos montañas", "pueblo-consuegra": "Tres molinos blancos y un castillo", "pueblo-cadaques": "Casas blancas y barcos en el mar", "pueblo-albarracin": "Casas rojas en la montaña", "pueblo-santillana": "Casas de piedra con flores y una iglesia", "pueblo-frigiliana": "Una calle con casas blancas, puertas azules y flores",
  "pueblo-cosa-fuente": "Agua en el centro de una plaza", "pueblo-cosa-castillo": "Un edificio antiguo con torres y una bandera", "pueblo-cosa-molino": "Un edificio blanco con cuatro brazos grandes", "pueblo-cosa-puente": "Una construcción sobre el agua", "pueblo-cosa-ayuntamiento": "Un edificio con un reloj y tres banderas", "pueblo-cosa-fiesta": "Personas en la plaza, por la noche, con luces de colores",
  "cosa-museo": "Un edificio con columnas", "cosa-playa": "Mar, arena y sol", "cosas-hotel": "Tres edificios iguales", "cosa-hotel": "Un edificio con muchas ventanas", "cosa-ciudad": "Muchos edificios, una calle y un coche", "cosa-estacion": "Un tren y un reloj",
  "estar-en-madrid": "Paula con una maleta al lado de un cartel: Madrid", "estar-en-barcelona": "Martin con una maleta en la playa, al lado de un cartel: Barcelona", "ser-alto": "Martin al lado de una puerta pequeña", "chica-salon": "Chica, un sofá, una televisión y una lámpara", "casa-terraza": "Una mesa y una silla al sol", "chica": "Una gata gris con ojos verdes", "chica-cocina": "Chica, una nevera y un horno",
  "bandera-rumania": "Una bandera azul, amarilla y roja", "muebles-sillas": "Unas sillas", "panel-trenes": "Panel de trenes: Madrid 9:15, Sevilla 13:00, Valencia 17:30, Bilbao 20:45", "comida-paella": "Arroz amarillo con gambas",
  "estar-enfermo": "Martin tiene un termómetro en la boca", "rutina-desayunar": "Paula con café, pan y zumo", "cosa-libro": "Un objeto verde con páginas",
  "persona-yo-q": "Paula habla. La luz está en Paula", "persona-tu-q": "Paula habla con Martin. La luz está en Martin", "persona-ella-q": "Martin habla con Chica. La luz está en Paula, lejos", "persona-nosotros-q": "Paula habla. La luz está en Paula y Martin", "persona-vosotros-q": "Paula habla con Martin y una amiga. La luz está en los dos", "persona-ellos-q": "Paula habla con Chica. La luz está en Martin y una amiga, lejos",
  "paula": "Paula sonríe", "martin": "Martin sonríe", "verbo-hablar": "Paula y Martin hablan", "tren-charla": "Paula y una mujer en el tren",
};
export const pic = (name, o) => { if (!ALT[name]) throw new Error(`no alt for ${name}`); return img(name, ALT[name], o); };

// Always the same order for the same words, but not the order they are written in.
const hash = (s) => [...s].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0, 2166136261);
export const mix = (list, seed = "") => { const r = [...list].sort((a, b) => (hash(seed + a) % 9973) - (hash(seed + b) % 9973)); return r.some((x, i) => x !== list[i]) ? r : r.reverse(); };
const lines = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));
const perRow = (n) => (n === 4 || n > 6 ? 4 : 3);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const page = (key, title, description, rows, o = {}) => ({ key, title, description, rows, ...o });

/** Short presentation, as a slide: [[picture | null, "text"], …] side by side. */
export const slide = (key, title, cols, vocab, o = {}) => page(key, title, "", [cols.map(([p, t]) => group([...(p ? [[pic(p)]] : []), [t]]))], { slide: true, vocab, ...o });
/** Flip cards: [[picture, "back", label], …] */
export const cards = (key, title, list, vocab, label = "¿Qué es?") =>
  page(key, title, "Mira el dibujo. Después, toca la tarjeta.", lines(list, perRow(list.length)).map((r) => r.map(([p, back, l]) => card({ img: p, alt: ALT[p] ?? (() => { throw new Error(p); })(), label: l ?? label }, back, { color: "blue" }))), { vocab });
/** Pictures (or sentences) with their words. */
export const pairs = (key, title, list, why, o = {}) => {
  const isPic = (x) => x in ALT, right = mix(list.map(([, r]) => r), key), long = right.some((r) => r.length > 22), left = list.map(([l]) => l);
  const show = isPic(left[0]) ? lines(left, perRow(left.length)).map((r) => r.map((x) => pic(x))) : null;
  const rows = show ? [...show, ...lines(right, long ? 2 : perRow(right.length)).map((r) => r.map((w) => word(w)))] : left.map((l, i) => [slate(l), word(right[i], { size: "LARGE" })]);
  return page(key, title, show ? "Haz clic en un dibujo y después en su pareja." : o.description ?? "Une la pregunta y la respuesta.", [...rows, [match({ pairs: list, explanation: why })]], { vocab: o.vocab });
};
/** Questions in frames, two per row: [[picture | null, "text", ["right", "wrong", …], why], …] */
export const ask = (key, title, list, o = {}) => page(key, title, o.description ?? "Mira y elige.", [
  ...(o.top ? [[pic(o.top)]] : []),
  ...lines(list.map((q, i) => [...q, `${key}-${i}`]), 2).flatMap((two) => [
    two.map(([p, t, answers, , id]) => group([...(p ? [[pic(p)]] : []), [t], ...mix(answers, id + key).map((a) => [word(a, { id: `${id}-${answers.indexOf(a)}` })])])),
    two.map(([, , answers, why, id]) => question({ answers: mix(answers, id + key).map((a) => `${id}-${answers.indexOf(a)}`), correct: `${id}-0`, explanation: why })),
  ]),
], { vocab: o.vocab });
/** Words into groups: cats = [["heading", picture | null, item, …], …]; items are words or pictures. */
export const groups = (key, title, cats, why, o = {}) => {
  const items = mix(cats.flatMap(([, , ...i]) => i), key), long = items.some((w) => w.length > 24);
  return page(key, title, o.description ?? "Arrastra cada palabra a su grupo.", [
    cats.map(([h, p], i) => group([[`### ${h}`], ...(p ? [[pic(p)]] : [])], { id: `g-${i}` })),
    ...lines(items, long ? 2 : items[0] in ALT ? perRow(items.length) : items.length > 8 ? 5 : 4).map((r) => r.map((w) => (w in ALT ? pic(w) : word(w)))),
    [classify({ categories: cats.map(([, , ...it], i) => [`g-${i}`, ...it]), explanation: why })],
  ], { vocab: o.vocab });
};
const frames = (list, n) => lines(list.map((x, i) => [...x, `b-${i}`]), n ?? (list.length === 4 ? 2 : 3)).map((r) => r.map((x) => group([...(x[0] ? [[pic(x[0])]] : []), [box(x[1], { id: x.at(-1) })]])));
/** Drag a word to each sentence: [[picture | null, "sentence with ___", "word"], …] */
export const gaps = (key, title, list, why, o = {}) => {
  const items = mix([...list.map((x) => x[2]), ...(o.extra ?? [])], key);
  return page(key, title, o.description ?? "Arrastra cada palabra a su frase.", [
    ...(o.top ? [[pic(o.top)]] : []), ...frames(list, o.cols), [group(lines(items, items.some((w) => w.length > 16) ? 2 : 4).map((r) => r.map((w) => word(w))))],
    [drag({ items, targets: list.map((x, i) => [`b-${i}`, x[2]]), explanation: why })],
  ], { vocab: o.vocab });
};
/** Write a word: [[picture | null, "sentence with ___", ["accepted", …]], …] */
export const write = (key, title, list, why, o = {}) => page(key, title, o.description ?? "Mira el dibujo y escribe la palabra.", [
  ...(o.top ? [[pic(o.top)]] : []), ...frames(list, o.cols), [blanks({ blanks: list.map((x, i) => [`b-${i}`, ...x[2]]), explanation: why })],
], { vocab: o.vocab });
/** Put the lines in order (written here in the right order). */
export const order = (key, title, picture, list, why, o = {}) => page(key, title, o.description ?? "Ordena la conversación.", [
  ...(picture ? [[pic(picture)]] : []), ...(list[0] in ALT ? lines(mix(list, key), 4).map((r) => r.map((x) => pic(x))) : mix(list, key).map((l) => [slate(l)])), [sort({ items: list, explanation: why })],
], { vocab: o.vocab });
/** Sentences, some wrong: right = [...], wrong = {"wrong": "right"}. */
export const errors = (key, pictures, right, wrong, why, o = {}) => {
  const all = mix([...right, ...Object.keys(wrong)], key), n = ["", "la frase que está", "las dos frases que están", "las tres frases que están"][Object.keys(wrong).length];
  return page(key, "¿Qué está mal?", "Lee las frases.", [
    ...(pictures.length ? [pictures.map((p) => pic(p))] : []), [findErrors({ prompt: `Toca ${n} mal.`, items: all, errors: wrong, explanation: why })], ...lines(all, 2).map((r) => r.map(slate)),
  ], { vocab: o.vocab });
};
