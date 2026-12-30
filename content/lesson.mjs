// Lesson content tool for the LOCAL database. `node content/lesson.mjs` prints the commands.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(DIR, ".out"), STATE = path.join(DIR, ".state.json");
const HELP = `node content/lesson.mjs <command>
  new a1.1.3            create the file for a lesson (course.unit.lesson, positions from 1)
  check <file>          check a lesson file; writes nothing
  apply <file> [--page <key|n>] [--force]
                        check, then save its pages as DRAFTS (never publishes; never deletes or reorders pages).
                        Stops if a page was edited in the panel since the last apply/pull; --force overwrites those edits
  show a1.1.2 [n]       print a lesson's pages (or page n) in the lesson format
  pull a1.1.2 [--force] write them to a file, to edit existing pages (--force replaces an existing file)
  draw <name…>          draw scenes of content/art/scenes into one sheet in content/.out (prints its path) to look at; uploads nothing
  image <name…> [--replace]   draw scenes and put them in the picture library (--replace updates a picture everywhere it is used)
  export a1.1.1 a1.2… [--force]
                        write one SQL file with those lessons (a1.2 = every lesson of the unit that has pages), to load into production.
                        Loading stops if a page was edited in production; --force overwrites those edits
  tracker               refresh content/a1/TRACKER.md and content/IMAGES.md (apply and image do it too)`;

const argv = process.argv.slice(2), flags = new Set(argv.filter((a) => a.startsWith("--")));
const pageFlag = argv.includes("--page") ? argv[argv.indexOf("--page") + 1] : null;
const [cmd, ...args] = argv.filter((a, i) => !a.startsWith("--") && argv[i - 1] !== "--page");
const fail = (m) => { console.error(m); process.exit(1); };
if (!cmd) { console.log(HELP); process.exit(0); }

const { sql, rows, q, DRAFT_HASH } = await import("./lib/db.mjs");
const readState = () => (existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : {});
const saveState = (s) => writeFileSync(STATE, JSON.stringify(s, null, 1));
const LESSON = `SELECT l.id, l.title, l.description, l.kind, u.title AS unit, u.course_id AS course, u.display_order + 1 AS u, l.display_order + 1 AS l FROM lessons l JOIN units u ON u.id = l.unit_id`;

function lessonByCode(code) {
  const m = code?.match(/^(a1|a2|b1|b2)\.(\d+)\.(\d+)$/i) ?? fail("give a lesson as course.unit.lesson, for example a1.1.3");
  return rows(`${LESSON} WHERE u.course_id = ${q(m[1].toLowerCase())} AND u.display_order = ${+m[2] - 1} AND l.display_order = ${+m[3] - 1}`)[0] ?? fail(`there is no lesson ${code}`);
}
const two = (n) => String(n).padStart(2, "0");
const slug = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
const fileOf = (x) => path.join(DIR, x.course, `u${two(x.u)}-l${two(x.l)}-${slug(x.title)}.mjs`);
const header = (x) => `// ${x.course.toUpperCase()} · Unidad ${x.u} (${x.unit}) · Lección ${x.l}: ${x.title}${x.description ? ` — ${x.description}` : ""}`;
const rel = (f) => path.relative(process.cwd(), f).replace(/\\/g, "/");

function library() {
  const images = new Map(), audio = new Map(), names = { images: new Map(), audio: new Map() };
  const add = (map, key, id) => map.set(key, map.has(key) ? [map.get(key), id].flat() : id);
  const pics = rows("SELECT id, file_name FROM lesson_images ORDER BY file_name, created_at");
  for (const p of pics) { add(images, p.file_name.replace(/\.\w+$/, ""), p.id); images.set(p.id, p.id); }
  for (const p of pics) { const n = p.file_name.replace(/\.\w+$/, ""); names.images.set(p.id, Array.isArray(images.get(n)) ? p.id : n); }
  for (const a of rows("SELECT id, name FROM lesson_audio")) { add(audio, a.name, a.id); audio.set(a.id, a.id); }
  for (const [n, id] of audio) if (!Array.isArray(id) && (n !== id || !names.audio.has(id))) names.audio.set(id, n);
  return { images, audio, names };
}

const pagesOf = (lessonId) => rows(`SELECT p.id, p.title, p.description, p.presentation, p.vocabulary, p.published_at IS NOT NULL AS published, ${DRAFT_HASH} AS hash,
  (SELECT coalesce(json_agg(b ORDER BY b.parent_block_id NULLS FIRST, b.display_order), '[]') FROM lesson_page_blocks b WHERE b.lesson_page_id = p.id) AS blocks
  FROM lesson_pages p WHERE p.lesson_id = ${q(lessonId)} ORDER BY p.display_order`);

async function source(x, pages) {
  const { pageSource } = await import("./lib/decompile.mjs"), { names } = library();
  const body = pages.map((p) => pageSource(p, names)).join("\n");
  const used = ["img", "btn", "box", "group", "card", "text", "raw", "question", "fill", "blanks", "drag", "match", "sort", "classify", "findErrors", "chat", "scene"].filter((f) => new RegExp(`\\b${f}\\(`).test(body));
  return `${header(x)}\nimport { ${used.join(", ")} } from "../lib/blocks.mjs";\n\nexport default {\n  lesson: "${x.id}",\n  pages: [\n${body}\n  ],\n};\n`;
}

async function compile(file) {
  if (!file || !existsSync(file)) fail(`file not found: ${file}`);
  const { compilePage } = await import("./lib/compile.mjs");
  const spec = (await import(pathToFileURL(path.resolve(file)).href)).default;
  const x = rows(`${LESSON} WHERE l.id = ${q(spec.lesson)}`)[0] ?? fail("the lesson of this file is not in the local database");
  const lib = library(), theory = x.kind === "THEORY", seen = new Set();
  let pages = spec.pages.map((p, i) => ({ spec: p, n: i + 1, ...compilePage(x.id, p, lib, { theory }) }));
  for (const p of pages) { if (seen.has(p.pageId)) p.errors.push("another page of the file has the same key/id"); seen.add(p.pageId); }
  if (pageFlag) pages = pages.filter((p) => p.spec.key === pageFlag || String(p.n) === pageFlag);
  if (!pages.length) fail("no page to work on");
  let bad = 0;
  for (const p of pages) {
    const acts = p.blocks.filter((b) => b.content.prompt !== undefined).length;
    console.log(`${p.errors.length ? "✗" : "✓"} ${p.n}. ${p.title} (${p.blocks.length} blocks, ${acts} activities, ${p.vocabulary.length} words)`);
    p.errors.forEach((e) => console.log(`    ✗ ${e}`)); p.warnings.forEach((w) => console.log(`    ! ${w}`));
    bad += p.errors.length;
  }
  if (bad) fail(`${bad} problem(s); nothing was saved`);
  return { x, pages, theory };
}

function insertPage(x, p, exists) {
  const id = q(p.pageId), out = [];
  const voc = `${q(JSON.stringify(p.vocabulary))}::jsonb`;
  if (exists) {
    out.push(`UPDATE lesson_pages SET title = ${q(p.title)}, description = ${q(p.description)}, presentation = ${q(p.presentation)}, vocabulary = ${voc}, has_unpublished_changes = true, updated_at = now() WHERE id = ${id};`,
      `DELETE FROM lesson_page_blocks WHERE lesson_page_id = ${id};`);
  } else {
    out.push(`INSERT INTO lesson_pages (id, lesson_id, title, description, presentation, vocabulary, display_order, has_unpublished_changes) VALUES (${id}, ${q(x.id)}, ${q(p.title)}, ${q(p.description)}, ${q(p.presentation)}, ${voc}, (SELECT count(*) FROM lesson_pages WHERE lesson_id = ${q(x.id)}), true);`);
  }
  // A group always comes before its children, so the parent exists.
  for (const b of p.blocks) out.push(`INSERT INTO lesson_page_blocks (id, lesson_page_id, parent_block_id, type, content, image_id, front_image_id, back_image_id, audio_id, display_order, row_index) VALUES (${[b.id, p.pageId, b.parent, b.type].map(q).join(", ")}, ${q(JSON.stringify(b.content))}::jsonb, ${[b.image, b.front, b.back, b.audio].map(q).join(", ")}, ${b.order}, ${b.row});`);
  return out;
}

async function apply(file) {
  const { x, pages, theory } = await compile(file), state = readState();
  const current = new Map(rows(`SELECT p.id, p.lesson_id, ${DRAFT_HASH} AS hash FROM lesson_pages p WHERE p.lesson_id = ${q(x.id)} OR p.id IN (${pages.map((p) => q(p.pageId)).join(", ")})`).map((p) => [p.id, p]));
  const fresh = pages.filter((p) => !current.has(p.pageId));
  if (theory && fresh.length) fail("a theory lesson has exactly one page: pull it first, then edit that page");
  for (const p of pages) if (p.spec.id && !current.has(p.pageId)) fail(`page ${p.n} has an id that no longer exists; give it a key instead`);
  for (const p of pages) if (current.has(p.pageId) && current.get(p.pageId).lesson_id !== x.id) fail(`page ${p.n} now belongs to another lesson`);
  if (current.size + fresh.length > 50) fail("a lesson can have at most 50 pages");
  const edited = pages.filter((p) => current.has(p.pageId) && state[p.pageId] !== current.get(p.pageId).hash);
  if (edited.length && !flags.has("--force")) fail(`nothing was saved: edited in the panel since the last apply/pull: ${edited.map((p) => `${p.n}. ${p.title}`).join("; ")}\nRun "show" to see the current version and bring those edits into the file, or use --page to apply other pages only.`);
  sql(["BEGIN;", `SELECT 1 FROM lessons WHERE id = ${q(x.id)} FOR UPDATE;`, ...pages.flatMap((p) => insertPage(x, p, current.has(p.pageId))), "COMMIT;"].join("\n"));
  for (const p of rows(`SELECT p.id, ${DRAFT_HASH} AS hash FROM lesson_pages p WHERE p.id IN (${pages.map((p) => q(p.pageId)).join(", ")})`)) state[p.id] = p.hash;
  saveState(state);
  console.log(`saved as drafts: ${pages.length - fresh.length} updated, ${fresh.length} new. Preview and publish in the panel:`);
  for (const p of pages) console.log(`  ${p.n}. http://localhost:8080/panel/vista-previa/${p.pageId}`);
  await tracker();
}

async function pull(code) {
  const x = lessonByCode(code), pages = pagesOf(x.id), file = fileOf(x);
  if (!pages.length) fail("the lesson has no pages yet; use new");
  if (existsSync(file) && !flags.has("--force")) fail(`${rel(file)} exists; --force replaces it with the database version`);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, await source(x, pages));
  const state = readState(); for (const p of pages) state[p.id] = p.hash; saveState(state);
  console.log(`${rel(file)}: ${pages.length} pages`);
}

async function show(code, n) {
  const x = lessonByCode(code), pages = pagesOf(x.id);
  if (!pages.length) return console.log(`${header(x)}\nno pages yet`);
  console.log(await source(x, n ? [pages[n - 1] ?? fail(`the lesson has ${pages.length} pages`)] : pages));
}

function create(code) {
  const x = lessonByCode(code), file = fileOf(x);
  if (existsSync(file)) fail(`${rel(file)} already exists`);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${header(x)}\nimport { img, btn, box, group, card, choice, question, fill, blanks, drag, match, sort, classify, findErrors, chat, scene } from "../lib/blocks.mjs";\n\nexport default {\n  lesson: "${x.id}",\n  pages: [\n  ],\n};\n`);
  console.log(`${rel(file)}${pagesOf(x.id).length ? " (this lesson already has pages: new ones are added after them)" : ""}`);
}

async function draw(names) {
  const scenes = {};
  for (const f of readdirSync(path.join(DIR, "art/scenes")).filter((f) => f.endsWith(".mjs"))) Object.assign(scenes, (await import(pathToFileURL(path.join(DIR, "art/scenes", f)).href)).default);
  const missing = names.filter((n) => !scenes[n]);
  if (!names.length || missing.length) fail(`${missing.length ? `no scene called ${missing.join(", ")}. ` : ""}Scenes: ${Object.keys(scenes).join(", ")}`);
  mkdirSync(OUT, { recursive: true });
  const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome"].find(existsSync) ?? fail("Chrome is needed to draw pictures");
  // Own page file per picture and process: several sessions may draw at the same time.
  const shot = async (html, out, w, h) => {
    const page = path.join(OUT, `draw-${process.pid}-${path.basename(out, ".png")}.html`);
    rmSync(out, { force: true });
    writeFileSync(page, `<!DOCTYPE html><meta charset="utf-8"><style>html,body{margin:0;background:transparent;overflow:hidden}svg,img{display:block}</style>${html}`);
    const status = await new Promise((done) => spawn(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--default-background-color=00000000", `--window-size=${w},${h}`, `--screenshot=${out}`, pathToFileURL(page).href], { stdio: "ignore" }).on("error", () => done(1)).on("close", done));
    rmSync(page, { force: true });
    if (status !== 0 || !existsSync(out)) fail(`Chrome could not draw ${out}`);
  };
  const files = names.map((n) => path.join(OUT, `${n}.png`)), queue = names.map((n, i) => [n, files[i]]);
  const worker = async () => { for (let job; (job = queue.shift());) {
    const [n, out] = job;
    await shot(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" viewBox="0 0 480 360"><defs><clipPath id="r"><rect width="480" height="360" rx="28"/></clipPath></defs><g clip-path="url(#r)">${scenes[n]}</g></svg>`, out, 480, 360);
  } };
  await Promise.all([1, 2, 3, 4].map(worker));
  const cols = Math.min(3, names.length), lines = Math.ceil(names.length / cols), sheet = path.join(OUT, `sheet-${names[0]}.png`);
  await shot(`<body style="display:grid;grid-template-columns:repeat(${cols},320px);gap:8px;background:#fff">${names.map((n) => `<img width="320" src="${n}.png">`).join("")}</body>`, sheet, cols * 328, lines * 248);
  console.log(`look at ${rel(sheet)}`);
  return files;
}

async function image(names) {
  const { images } = library();
  const dup = names.filter((n) => Array.isArray(images.get(n)));
  if (dup.length) fail(`several library files are called ${dup.join(", ")}; choose another name`);
  const there = names.filter((n) => images.has(n));
  if (there.length && !flags.has("--replace")) fail(`already in the library: ${there.join(", ")}. --replace updates them on every page that uses them`);
  const files = await draw(names);
  sql(["BEGIN;", ...names.map((n, i) => {
    const bytes = readFileSync(files[i]), data = `decode('${bytes.toString("hex")}', 'hex')`;
    return images.has(n)
      ? `UPDATE lesson_images SET data = ${data}, byte_size = ${bytes.length}, content_type = 'image/png', version = version + 1, updated_at = now() WHERE id = ${q(images.get(n))};`
      : `INSERT INTO lesson_images (file_name, content_type, byte_size, data) VALUES (${q(n + ".png")}, 'image/png', ${bytes.length}, ${data});`;
  }), "COMMIT;"].join("\n"));
  console.log(`library: ${names.length - there.length} added, ${there.length} replaced`);
  await tracker();
}

async function exportLessons(codes) {
  if (!codes.length) fail("say which lessons, for example: export a1.1.1 a1.1.2 (or a1.1 for the whole unit)");
  const found = new Map();
  for (const code of codes) {
    const unit = code.match(/^(a1|a2|b1|b2)\.(\d+)$/i);
    const some = (unit ? rows(`${LESSON} WHERE u.course_id = ${q(unit[1].toLowerCase())} AND u.display_order = ${+unit[2] - 1} ORDER BY l.display_order`) : [lessonByCode(code)])
      .map((x) => ({ ...x, code: `${x.course}.${x.u}.${x.l}`, count: rows(`SELECT count(*) AS n FROM lesson_pages WHERE lesson_id = ${q(x.id)}`)[0].n }));
    if (!some.some((x) => x.count)) fail(`${code} has no pages to export`);
    for (const x of some) if (x.count) found.set(x.id, x);
  }
  const { exportSql } = await import("./lib/export.mjs");
  const lessons = [...found.values()], state = readState(), history = (state.exported ??= {});
  const { text, pages } = exportSql(lessons, history, { force: flags.has("--force") });
  mkdirSync(OUT, { recursive: true });
  const file = path.join(OUT, `export-${codes.map((c) => c.toLowerCase()).join("_").slice(0, 80)}.sql`);
  writeFileSync(file, text);
  for (const p of pages) history[p.id] = [...new Set([...(history[p.id] ?? []), p.hash])];
  saveState(state);
  for (const x of lessons) {
    const own = pages.filter((p) => p.lesson_id === x.id), drafts = own.filter((p) => !p.published).length, pending = own.filter((p) => p.published && p.pending).length;
    console.log(`${x.code} ${x.title}: ${own.length} pages${drafts ? `, ${drafts} never published (they arrive as drafts)` : ""}${pending ? `, ${pending} with unpublished changes` : ""}`);
  }
  console.log(`\n${rel(file)} (${(Buffer.byteLength(text) / 1048576).toFixed(1)} MB)\nBack up production, copy the file to the server and load it there:\n  docker compose exec -T postgres psql -U kuky -d kuky < ${path.basename(file)}`);
}

async function tracker() {
  const file = path.join(DIR, "a1/TRACKER.md"), { names } = library();
  const lessons = rows(`SELECT x.*, (SELECT coalesce(json_agg(json_build_object('title', p.title, 'state', CASE WHEN p.published_at IS NULL THEN 'draft' WHEN p.has_unpublished_changes THEN 'changed' ELSE 'published' END, 'vocabulary', p.vocabulary,
    'acts', (SELECT coalesce(json_agg(DISTINCT b.type), '[]') FROM lesson_page_blocks b WHERE b.lesson_page_id = p.id AND b.type NOT IN ('TEXT','IMAGE','BUTTON','TEXT_INPUT','GROUP'))) ORDER BY p.display_order), '[]') FROM lesson_pages p WHERE p.lesson_id = x.id) AS pages
    FROM (${LESSON} WHERE u.course_id = 'a1') x ORDER BY x.u, x.l`);
  const label = { ACTIVITY: "question", FILL_ANSWER: "fill", MULTI_BLANK: "blanks", DRAG_DROP_LINKED: "drag", MATCHING: "match", SORT: "sort", CLASSIFY: "classify", FIND_ERRORS: "findErrors", CHAT: "chat", SCENE: "scene", FLIP_CARD: "cards" };
  const units = Map.groupBy(lessons, (l) => l.u), NOTES = "## Notes (written by hand, kept)";
  const old = existsSync(file) ? readFileSync(file, "utf8") : "";
  const notes = old.includes(NOTES) ? old.slice(old.indexOf(NOTES) + NOTES.length).trim() : "- (none yet)";
  const done = lessons.filter((l) => l.pages.length);
  const md = [
    "# A1 tracker", "", "Written by `node content/lesson.mjs tracker` from the local database. Only the notes at the end are edited by hand.", "",
    "## Lessons with pages", "",
    ...done.flatMap((l) => [`### a1.${l.u}.${l.l} ${l.title} (${l.unit})`, "",
      ...l.pages.map((p, i) => `${i + 1}. ${p.title}${p.state === "published" ? "" : ` [${p.state}]`}${p.acts.length ? ` — ${p.acts.map((a) => label[a]).join(", ")}` : ""}`),
      ...((v) => (v.length ? ["", `Vocabulary: ${v.join(" · ")}`] : []))(l.pages.flatMap((p) => p.vocabulary.map((w) => w.es))), ""]),
    "## All lessons (number = position; ✓ = has pages)", "",
    ...[...units].map(([u, ls]) => `- **${u} ${ls[0].unit}**: ${ls.map((l) => `${l.l}${l.pages.length ? "✓" : ""} ${l.title}`).join(" · ")}`), "",
    NOTES, "", notes, "",
  ];
  writeFileSync(file, md.join("\n"));
  const pics = rows(`SELECT i.id, i.file_name, (SELECT count(*) FROM lesson_page_blocks b WHERE i.id IN (b.image_id, b.front_image_id, b.back_image_id)) AS uses,
    (SELECT CASE WHEN b.image_id = i.id THEN b.content->>'alt' WHEN b.front_image_id = i.id THEN b.content#>>'{front,alt}' ELSE b.content#>>'{back,alt}' END FROM lesson_page_blocks b WHERE i.id IN (b.image_id, b.front_image_id, b.back_image_id) ORDER BY b.created_at DESC LIMIT 1) AS alt FROM lesson_images i ORDER BY i.file_name`);
  writeFileSync(path.join(DIR, "IMAGES.md"), ["# Picture library", "", "Use the name in `img(\"name\", \"alt\")`. Written by `node content/lesson.mjs tracker`.", "", ...pics.map((p) => `- \`${names.images.get(p.id)}\`${names.images.get(p.id) === p.id ? ` (${p.file_name})` : ""}${p.alt ? ` — ${p.alt}` : ""}${+p.uses ? "" : " [unused]"}`), ""].join("\n"));
  console.log("updated content/a1/TRACKER.md and content/IMAGES.md");
}

const commands = { new: () => create(args[0]), check: () => compile(args[0]), apply: () => apply(args[0]), show: () => show(args[0], args[1]), pull: () => pull(args[0]), draw: () => draw(args), image: () => image(args), export: () => exportLessons(args), tracker };
await (commands[cmd] ?? (() => fail(HELP)))();
