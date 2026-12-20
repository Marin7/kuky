// Progress of a signed-out visitor, kept only in this browser: lesson pages (spec 096) and game
// rounds, each under its own versioned key (pages are carried into the account on sign-in, games
// are not). A key holds the completed ids and when each was first completed here — nothing else,
// nothing personal. Every function is safe to call anywhere: storage that is missing (SSR), disabled,
// refused (private mode) or full never throws, it just reads as unusable or fails the write.

interface Slot {
  key: string;
  /** The one field of the stored object, mapping id → first completion time. */
  field: "pages" | "rounds";
}
const PAGES: Slot = { key: "kuky.progress.v1", field: "pages" };
const GAMES: Slot = { key: "kuky.games.v1", field: "rounds" };
const PROBE_KEY = "kuky.progress.probe";
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** Whether this browser lets the site store and read data right now. */
export function isGuestStorageUsable(): boolean {
  const s = storage();
  if (!s) return false;
  try {
    s.setItem(PROBE_KEY, "1");
    s.removeItem(PROBE_KEY);
    return true;
  } catch {
    return false;
  }
}

/** Keeps only well-formed entries: an id (UUID) mapped to a time string. */
function parse(raw: string | null, field: Slot["field"]): Map<string, string> {
  const result = new Map<string, string>();
  if (!raw) return result;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return result;
  }
  const entries = (data as Record<string, unknown> | null)?.[field];
  if (!entries || typeof entries !== "object" || Array.isArray(entries))
    return result;
  for (const [id, at] of Object.entries(entries as Record<string, unknown>)) {
    if (UUID_RE.test(id) && typeof at === "string") result.set(id, at);
  }
  return result;
}

function read(slot: Slot): Map<string, string> | null {
  const s = storage();
  if (!s) return null;
  try {
    return parse(s.getItem(slot.key), slot.field);
  } catch {
    return null;
  }
}

function write(s: Storage, slot: Slot, entries: Map<string, string>) {
  if (entries.size === 0) s.removeItem(slot.key);
  else
    s.setItem(
      slot.key,
      JSON.stringify({ [slot.field]: Object.fromEntries(entries) }),
    );
}

function add(slot: Slot, id: string): boolean {
  const s = storage();
  if (!s) return false;
  try {
    const entries = parse(s.getItem(slot.key), slot.field);
    if (entries.has(id)) return true;
    entries.set(id, new Date().toISOString());
    write(s, slot, entries);
    return true;
  } catch {
    return false;
  }
}

/**
 * The stored completions (page id → first completion time), or `null` when storage cannot be
 * used. Unreadable or foreign data reads as no completions.
 */
export function readGuestCompletions(): Map<string, string> | null {
  return read(PAGES);
}

/**
 * Records the page as completed in this browser; an already stored page keeps its first time.
 * Returns false when the browser refused the write (the page then simply isn't recorded).
 */
export function addGuestCompletion(pageId: string): boolean {
  return add(PAGES, pageId);
}

/** Removes the given pages (after they reached the account); others recorded meanwhile stay. */
export function removeGuestCompletions(pageIds: Iterable<string>): void {
  const s = storage();
  if (!s) return;
  try {
    const pages = parse(s.getItem(PAGES.key), PAGES.field);
    for (const id of pageIds) pages.delete(id);
    write(s, PAGES, pages);
  } catch {
    // Nothing to do: the copy stays and is uploaded again later (harmless, idempotent).
  }
}

/** Like {@link readGuestCompletions}, for game rounds (word, wheel or set id → first completion). */
export function readGuestGameCompletions(): Map<string, string> | null {
  return read(GAMES);
}

/** Like {@link addGuestCompletion}, for a game's word, wheel or set. */
export function addGuestGameCompletion(id: string): boolean {
  return add(GAMES, id);
}
