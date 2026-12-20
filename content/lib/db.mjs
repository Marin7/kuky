// Talks to the LOCAL development database through psql. The host is fixed on purpose: this tool never touches production.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

const PSQL = ["C:/Program Files/PostgreSQL/18/bin/psql.exe", "/usr/lib/postgresql/18/bin/psql"].find(existsSync) ?? "psql";

export function sql(text) {
  const r = spawnSync(PSQL, ["-h", "localhost", "-U", "kuky", "-d", process.env.KUKY_DB ?? "kuky_dev", "-v", "ON_ERROR_STOP=1", "-qAt", "-f", "-"], {
    input: text, encoding: "utf8", maxBuffer: 1 << 28,
    env: { ...process.env, PGPASSWORD: "kuky", PGCLIENTENCODING: "UTF8" },
  });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(r.stderr.trim());
  return r.stdout.trim();
}

/** Rows of a SELECT as objects. */
export const rows = (select) => JSON.parse(sql(`SELECT coalesce(json_agg(t), '[]') FROM (${select}) t;`));

export const q = (v) => (v == null ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);

/** Fingerprint of a page's draft, used to notice edits made in the panel. */
export const DRAFT_HASH = `md5(p.title || '|' || p.description || '|' || p.presentation || '|' || p.vocabulary::text || '|' || coalesce((
  SELECT string_agg(concat_ws('~', b.id, b.parent_block_id, b.type, b.content::text, b.image_id, b.front_image_id, b.back_image_id, b.audio_id, b.display_order, b.row_index), '|' ORDER BY b.id)
  FROM lesson_page_blocks b WHERE b.lesson_page_id = p.id), ''))`;
