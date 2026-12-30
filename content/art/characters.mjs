// Writes the characters of the face-to-face scenes (spec 099) into the app, drawn by the same kit as the lesson
// pictures. Run it again after redrawing one of them in kit.mjs: node content/art/characters.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chica, martin, paula } from "./kit.mjs";

const OUT = new URL("../../front-end/src/assets/characters/", import.meta.url);
// One frame for all three; bodies reach its bottom edge, so they stand on whatever is below.
const CHARACTERS = { paula: paula(0, 0), martin: martin(0, 0), chica: chica(-13, 195, 0.75) };

mkdirSync(OUT, { recursive: true });
for (const [name, drawing] of Object.entries(CHARACTERS)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-110 -95 220 290">${drawing}</svg>`;
  const file = fileURLToPath(new URL(`${name}.svg`, OUT));
  writeFileSync(file, `${svg.replace(/>\s+</g, "><").trim()}\n`);
  console.log(file);
}
