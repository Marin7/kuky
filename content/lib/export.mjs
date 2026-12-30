// Builds one SQL file that copies lessons, with their unit, pages, pictures and audio, to another database.
// This only reads the local database; the user loads the file into production. The file can be loaded again after a newer export.
import { sql, rows, q, DRAFT_HASH } from "./db.mjs";

const TABLES = ["units", "lessons", "lesson_images", "lesson_audio", "lesson_pages", "lesson_page_blocks", "lesson_page_published_blocks"];
const list = (ids) => (ids.length ? ids.map(q).join(", ") : "NULL");
const uuids = (ids) => `ARRAY[${ids.map(q).join(", ")}]::uuid[]`;

/** `history` maps a page id to the fingerprints of its earlier exports: a page that matches none of them was edited in production. */
export function exportSql(lessons, history, { force = false } = {}) {
  const lessonIds = lessons.map((l) => l.id);
  const pages = rows(`SELECT p.id, p.title, p.lesson_id, p.published_at IS NOT NULL AS published, p.has_unpublished_changes AS pending, ${DRAFT_HASH} AS hash FROM lesson_pages p WHERE p.lesson_id IN (${list(lessonIds)}) ORDER BY p.display_order`);
  const ofPages = `lesson_page_id IN (${list(pages.map((p) => p.id))})`;
  const media = (cols) => ["lesson_page_blocks", "lesson_page_published_blocks"].flatMap((t) => cols.map((c) => `SELECT ${c} FROM ${t} WHERE ${ofPages}`)).join(" UNION ");
  // A chat or a scene names its clips in its content.
  const chatClips = ["lesson_page_blocks", "lesson_page_published_blocks"].map((t) => `SELECT CAST(m ->> 'audioId' AS uuid) FROM ${t}, jsonb_array_elements(content -> 'messages') m WHERE type IN ('CHAT', 'SCENE') AND ${ofPages}`).join(" UNION ");
  const where = {
    units: `id IN (SELECT unit_id FROM lessons WHERE id IN (${list(lessonIds)}))`,
    lessons: `id IN (${list(lessonIds)})`,
    lesson_images: `id IN (${media(["image_id", "front_image_id", "back_image_id"])})`,
    lesson_audio: `id IN (${media(["audio_id"])} UNION ${chatClips})`,
    lesson_pages: `lesson_id IN (${list(lessonIds)})`,
    lesson_page_blocks: ofPages,
    lesson_page_published_blocks: ofPages,
  };
  // Kept as the text PostgreSQL wrote (never parsed here), so the content arrives exactly as it is.
  const staged = TABLES.map((t) => `CREATE TEMP TABLE x_${t} ON COMMIT DROP AS SELECT * FROM json_populate_recordset(NULL::public.${t}, ${q(sql(`SELECT coalesce(json_agg(t), '[]') FROM ${t} t WHERE ${where[t]};`))});`);
  const columns = rows(`SELECT table_name || '.' || column_name AS c FROM information_schema.columns WHERE table_schema = 'public' AND table_name IN (${list(TABLES)})`).map((r) => r.c);
  const ids = (select) => rows(select).map((r) => r.id);
  const unitOrder = ids(`SELECT id FROM units WHERE course_id IN (SELECT course_id FROM units WHERE ${where.units}) ORDER BY course_id, display_order`);
  const lessonOrder = ids(`SELECT id FROM lessons WHERE unit_id IN (SELECT id FROM units WHERE ${where.units}) ORDER BY unit_id, display_order`);

  // Positions stay 0..n-1: the local order first, then whatever exists only in the target. Other parents are left as they are.
  const reorder = (t, parent, order) => `UPDATE ${t} t SET display_order = o.n FROM (SELECT id, row_number() OVER (PARTITION BY ${parent} ORDER BY array_position(${uuids(order)}, id) NULLS LAST, display_order, created_at) - 1 AS n FROM ${t}) o WHERE o.id = t.id AND t.display_order <> o.n;`;
  const upsert = (t, cols, extra = "") => `INSERT INTO ${t} SELECT * FROM x_${t} ON CONFLICT (id) DO UPDATE SET ${cols.map((c) => `${c} = excluded.${c}`).join(", ")}${extra};`;
  const newer = (t) => `, version = greatest(${t}.version + 1, excluded.version) WHERE excluded.updated_at > ${t}.updated_at AND excluded.data <> ${t}.data`;
  const draft = ["lesson_id", "title", "description", "vocabulary", "presentation", "updated_at"];
  const live = ["published_title", "published_description", "published_vocabulary", "published_presentation", "published_at"];

  const checks = `DO $check$
DECLARE found text;
BEGIN
  SELECT string_agg(title, '; ') INTO found FROM x_units x WHERE EXISTS (SELECT 1 FROM units u WHERE u.course_id = x.course_id AND lower(u.title) = lower(x.title) AND u.id <> x.id);
  IF found IS NOT NULL THEN RAISE EXCEPTION 'Nothing was loaded: this database already has its own unit with the same title: %', found; END IF;
  SELECT string_agg(title, '; ') INTO found FROM x_lessons x WHERE EXISTS (SELECT 1 FROM lessons l WHERE l.unit_id = x.unit_id AND lower(l.title) = lower(x.title) AND l.id <> x.id);
  IF found IS NOT NULL THEN RAISE EXCEPTION 'Nothing was loaded: this database already has its own lesson with the same title: %', found; END IF;${force ? "" : `
  SELECT string_agg(p.title, '; ') INTO found FROM lesson_pages p JOIN x_known k ON k.id = p.id WHERE NOT ${DRAFT_HASH} = ANY (k.hashes);
  IF found IS NOT NULL THEN RAISE EXCEPTION 'Nothing was loaded: pages edited in this database since the last export: %. Export with --force to overwrite them.', found; END IF;`}
END $check$;`;

  const text = [
    `-- Kuky lessons: ${lessons.map((l) => l.code).join(", ")}. Load with psql; everything is saved, or nothing.`,
    "\\set ON_ERROR_STOP on", "SET client_encoding = 'UTF8';", "SET standard_conforming_strings = on;", "BEGIN;",
    `DO $check$
DECLARE missing text;
BEGIN
  SELECT string_agg(c, ', ') INTO missing FROM unnest(ARRAY[${list(columns)}]) c WHERE NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name || '.' || column_name = c);
  IF missing IS NOT NULL THEN RAISE EXCEPTION 'Nothing was loaded: deploy the current back-end first, this database does not have: %', missing; END IF;
END $check$;`,
    "LOCK TABLE units, lessons, lesson_pages, lesson_page_blocks, lesson_page_published_blocks IN SHARE ROW EXCLUSIVE MODE;",
    ...staged,
    `CREATE TEMP TABLE x_known (id uuid, hashes text[]) ON COMMIT DROP;`,
    ...pages.map((p) => `INSERT INTO x_known VALUES (${q(p.id)}, ARRAY[${list([...new Set([...(history[p.id] ?? []), p.hash])])}]);`),
    checks,
    upsert("units", ["title", "description", "updated_at"]),
    upsert("lessons", ["unit_id", "title", "description", "kind", "updated_at"]),
    // A picture or recording replaced later in the target is kept.
    upsert("lesson_images", ["file_name", "content_type", "byte_size", "data", "updated_at"], newer("lesson_images")),
    upsert("lesson_audio", ["name", "file_name", "content_type", "byte_size", "duration_ms", "data", "updated_at"], newer("lesson_audio")),
    // A page never published locally keeps the version visitors already see in the target, if there is one.
    upsert("lesson_pages", draft, `, has_unpublished_changes = excluded.has_unpublished_changes OR excluded.published_at IS NULL, ${live.map((c) => `${c} = CASE WHEN excluded.published_at IS NULL THEN lesson_pages.${c} ELSE excluded.${c} END`).join(", ")}`),
    "DELETE FROM lesson_page_blocks WHERE lesson_page_id IN (SELECT id FROM x_lesson_pages);",
    "INSERT INTO lesson_page_blocks SELECT * FROM x_lesson_page_blocks;",
    "DELETE FROM lesson_page_published_blocks WHERE lesson_page_id IN (SELECT id FROM x_lesson_pages WHERE published_at IS NOT NULL);",
    "INSERT INTO lesson_page_published_blocks SELECT * FROM x_lesson_page_published_blocks;",
    reorder("units", "course_id", unitOrder), reorder("lessons", "unit_id", lessonOrder), reorder("lesson_pages", "lesson_id", pages.map((p) => p.id)),
    "\\echo Pages that exist only in this database (kept, at the end of their lesson; delete them in the panel if they are not wanted):",
    "SELECT l.title AS lesson, p.title AS page FROM lesson_pages p JOIN x_lessons l ON l.id = p.lesson_id WHERE p.id NOT IN (SELECT id FROM x_lesson_pages) ORDER BY 1, p.display_order;",
    "\\echo Loaded:",
    "SELECT l.title AS lesson, count(p.id) AS pages, count(p.published_at) AS published FROM x_lessons l LEFT JOIN lesson_pages p ON p.lesson_id = l.id GROUP BY l.id, l.title ORDER BY l.title;",
    "COMMIT;", "",
  ].join("\n");
  return { text, pages };
}
