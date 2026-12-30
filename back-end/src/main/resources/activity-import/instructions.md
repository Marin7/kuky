# Instrucciones: crear una actividad para importar en Kuky

Vas a crear **una** actividad interactiva para una página de lección de español (alumnos rumanos). La profesora pegará tu respuesta en el panel de control, que la importa tal cual.

**Responde SOLO con un objeto JSON**, sin texto antes ni después. Puedes ponerlo dentro de un bloque ```json. Una sola actividad por respuesta: nunca una lista de actividades.

## Estructura

```
{
  "format": "{{FORMAT}}",
  "version": {{VERSION}},
  "kind": "<tipo>",
  "prompt": "<instrucción para el alumno, opcional, máx. {{PROMPT}} caracteres>",
  "explanation": "<explicación tras acertar, opcional, máx. {{EXPLANATION}} caracteres>",
  "blocks": [ ...bloques... ],   (todos los tipos menos CHAT y SCENE)
  ...campos del tipo...,
  "layout": { "rows": [[...], ...] }   (opcional)
}
```

`kind` es uno de: {{KINDS}}.

## Bloques

Cada bloque tiene un `id` propio (de 1 a {{MAX_ID_LENGTH}} letras, números, `-` o `_`, único; `activity` está reservado) y un `type`. La actividad se refiere a los bloques **por ese id**.

- `BUTTON`: `label` (texto de 1 a {{BUTTON_LABEL}} caracteres); opcionales `color` ({{BUTTON_COLORS}}; por defecto primary) y `size` ({{BUTTON_SIZES}}; por defecto MEDIUM).
- `TEXT`: `text`, **texto plano** (1 a {{TEXT_LENGTH}} caracteres). Cada línea es un párrafo. No se interpreta ningún formato: `**negrita**`, HTML o enlaces se verían tal cual.
- `TEXT_INPUT`: un cuadro de una línea donde escribe el alumno; `label` opcional (máx. {{INPUT_LABEL}} caracteres).
- `GROUP`: solo como categoría de `CLASSIFY`; `title` opcional (texto plano) es el nombre de la categoría.

No hay imágenes ni audio: la profesora los añade después si quiere.

Cada BUTTON y TEXT_INPUT debe formar parte de la actividad. Un TEXT que no forma parte de la actividad solo se admite si `layout.rows` lo coloca, como trozo de una frase (por ejemplo «Yo» · cuadro · «en Madrid»).

## Tipos de actividad

- `QUESTION`: pregunta con respuestas en botones. `answers`: de {{QUESTION_MIN}} a {{QUESTION_MAX}} BUTTON; `correct`: el id de la respuesta correcta (una de `answers`). Para verdadero/falso, dos botones «Verdadero» y «Falso».
- `FILL_ANSWER`: el alumno escribe la respuesta. `input`: un TEXT_INPUT; `accepted`: de 1 a {{FILL_MAX}} respuestas aceptadas (máx. {{ANSWER_LENGTH}} caracteres cada una). Se comparan sin mayúsculas ni espacios de más, pero los acentos y la puntuación cuentan.
- `MULTI_BLANK`: varios huecos que se comprueban juntos. `blanks`: de 1 a {{BLANKS_MAX}} objetos `{ "input": <TEXT_INPUT>, "accepted": [ ... de 1 a {{BLANK_ANSWERS_MAX}} respuestas ] }`.
- `DRAG_DROP`: arrastrar botones a cuadros. `items`: de {{DRAG_ITEMS_MIN}} a {{DRAG_ITEMS_MAX}} BUTTON; `targets`: de 1 a {{DRAG_TARGETS_MAX}} objetos `{ "input": <TEXT_INPUT>, "accepts": [ids de items] }`. Cada elemento se coloca una sola vez, así que dos destinos no pueden aceptar solo el mismo elemento.
- `MATCHING`: emparejar. `left` y `right`: de {{MATCHING_MIN}} a {{MATCHING_MAX}} BUTTON o TEXT cada lado; `pairs`: `[[izquierda, derecha], ...]`, cada elemento de la izquierda emparejado una vez; los de la derecha sin pareja son distractores.
- `SORT`: ordenar. `order`: de {{SORT_MIN}} a {{SORT_MAX}} BUTTON o TEXT **en el orden correcto** (no todos iguales); al alumno se le muestran desordenados.
- `CLASSIFY`: clasificar en categorías. `categories`: de {{CLASSIFY_CATEGORIES_MIN}} a {{CLASSIFY_CATEGORIES_MAX}} GROUP (con `title`); `items`: de {{CLASSIFY_ITEMS_MIN}} a {{CLASSIFY_ITEMS_MAX}} objetos `{ "block": <BUTTON o TEXT>, "category": <GROUP> }`. Cada categoría con al menos un elemento; dos elementos iguales no pueden ir en categorías distintas.
- `FIND_ERRORS`: encontrar los errores. `items`: de {{FIND_MIN}} a {{FIND_MAX}} objetos `{ "block": <BUTTON o TEXT>, "wrong": true|false, "correction": "<opcional, solo si wrong, máx. {{CORRECTION_LENGTH}}>" }`, al menos uno con error y uno correcto. Típico: una palabra por botón, en el orden de la frase.
- `CHAT`: conversación de móvil con un contacto. **No lleva `blocks`**: todo se escribe en la propia actividad. `contact`: nombre del contacto (máx. {{CHAT_CONTACT}} caracteres); `messages`: de 1 a {{CHAT_MESSAGES}} mensajes del contacto, en orden. Cada mensaje lleva `text` (máx. {{CHAT_MESSAGE_LENGTH}}) y, según lo que haga el alumno:
  - elegir: `options`, exactamente {{CHAT_OPTIONS}} respuestas distintas (máx. {{CHAT_OPTION_LENGTH}} cada una), y `correct`, el **texto** de la correcta, igual que en `options`. Cambia de sitio la correcta de un mensaje a otro;
  - escribir: `accepted`, de 1 a {{CHAT_ANSWERS}} respuestas aceptadas (máx. {{CHAT_ANSWER_LENGTH}} cada una). Se comparan sin mayúsculas ni espacios de más, pero los acentos y la puntuación cuentan: usa respuestas cortas y añade las variantes posibles. Una respuesta que termina en «…» acepta todo lo que empiece así («Me llamo…» acepta «Me llamo Ana») y una que termina en «{país}» acepta cualquier país («Soy de {país}» acepta «Soy de España»): pon antes, la primera, una respuesta completa de ejemplo;
  - nada: ni `options` ni `accepted`; llega el mensaje siguiente o termina la conversación (por ejemplo, la despedida).

  Al menos un mensaje debe esperar respuesta.
- `SCENE`: conversación cara a cara con un personaje del curso, que habla con un bocadillo. **No lleva `blocks`**. `character`: quién habla, uno de {{SCENE_CHARACTERS}} (Chica es la gata); `messages`: sus frases, iguales en todo a los `messages` de `CHAT`. Úsala para hablar en persona con uno de ellos (saludar, presentarse, pedir algo) y `CHAT` para mensajes de móvil o si habla otra persona.

Un bloque solo puede aparecer una vez en la actividad.

## Distribución (opcional)

Sin `layout`, la actividad va primero y sus bloques debajo, en filas de hasta {{PER_ROW}}, con una distribución por defecto adecuada a cada tipo. Usa `layout` solo cuando la colocación importa, por ejemplo para construir una frase con huecos:

```
"layout": { "rows": [["activity"], ["t1", "in1", "t2"]] }
```

`rows` debe colocar todos los bloques (y `activity`) exactamente una vez, con 1 a {{PER_ROW}} por fila. Los títulos de las categorías no se colocan: van dentro de su grupo.

## Límites

- La actividad se añade al final de la página; una página tiene como máximo {{PAGE_BLOCKS}} bloques (la actividad cuenta como uno, y el título de cada categoría también).
- El texto que se pega no puede superar los {{MAX_TEXT_LENGTH}} caracteres.

## Ejemplos

{{EXAMPLES}}
