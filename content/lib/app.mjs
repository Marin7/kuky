// Loads the limits and completeness checks straight from the front-end source, so this tool can never drift from the app.
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../front-end/src");
const API_STUB = "data:text/javascript,export const API_ORIGIN='';export const apiFetch=()=>{};export default {}";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "@/lib/api") return { url: API_STUB, shortCircuit: true };
    if (spec.startsWith("@/")) {
      const f = path.join(SRC, spec.slice(2) + ".ts");
      if (existsSync(f)) return next(pathToFileURL(f).href, ctx);
    }
    return next(spec, ctx);
  },
});

const load = (f) => import(pathToFileURL(path.join(SRC, "lib", f)).href);
export const app = Object.assign(
  {},
  ...(await Promise.all(
    ["pageBlocks.ts", "pageLayout.ts", "vocabulary.ts", "classifyActivity.ts", "findErrorsActivity.ts", "chatActivity.ts", "sortActivity.ts"].map(load),
  )),
);
