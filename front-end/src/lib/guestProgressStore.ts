// Spec 096: progress of a signed-out visitor, kept only in this browser under one versioned key.
// It holds the completed page ids and when each was first completed here — nothing else, nothing
// personal. Every function is safe to call anywhere: storage that is missing (SSR), disabled,
// refused (private mode) or full never throws, it just reads as unusable or fails the write.

const KEY = "kuky.progress.v1";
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

/** Keeps only well-formed entries: a page id (UUID) mapped to a time string. */
function parse(raw: string | null): Map<string, string> {
  const result = new Map<string, string>();
  if (!raw) return result;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return result;
  }
  const pages = (data as { pages?: unknown } | null)?.pages;
  if (!pages || typeof pages !== "object" || Array.isArray(pages))
    return result;
  for (const [id, at] of Object.entries(pages as Record<string, unknown>)) {
    if (UUID_RE.test(id) && typeof at === "string") result.set(id, at);
  }
  return result;
}

/**
 * The stored completions (page id → first completion time), or `null` when storage cannot be
 * used. Unreadable or foreign data reads as no completions.
 */
export function readGuestCompletions(): Map<string, string> | null {
  const s = storage();
  if (!s) return null;
  try {
    return parse(s.getItem(KEY));
  } catch {
    return null;
  }
}

function write(s: Storage, pages: Map<string, string>) {
  if (pages.size === 0) s.removeItem(KEY);
  else s.setItem(KEY, JSON.stringify({ pages: Object.fromEntries(pages) }));
}

/**
 * Records the page as completed in this browser; an already stored page keeps its first time.
 * Returns false when the browser refused the write (the page then simply isn't recorded).
 */
export function addGuestCompletion(pageId: string): boolean {
  const s = storage();
  if (!s) return false;
  try {
    const pages = parse(s.getItem(KEY));
    if (pages.has(pageId)) return true;
    pages.set(pageId, new Date().toISOString());
    write(s, pages);
    return true;
  } catch {
    return false;
  }
}

/** Removes the given pages (after they reached the account); others recorded meanwhile stay. */
export function removeGuestCompletions(pageIds: Iterable<string>): void {
  const s = storage();
  if (!s) return;
  try {
    const pages = parse(s.getItem(KEY));
    for (const id of pageIds) pages.delete(id);
    write(s, pages);
  } catch {
    // Nothing to do: the copy stays and is uploaded again later (harmless, idempotent).
  }
}
