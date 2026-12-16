// Spec 096: carries pages completed in this browser while signed out into the signed-in account.
// Silent by design (no message); a failure or a slow server keeps the browser copy for the next
// signed-in page load. Only the ids read for an upload are removed after it succeeded, so pages a
// guest tab records meanwhile are never lost.
import {
  readGuestCompletions,
  removeGuestCompletions,
} from "@/lib/guestProgressStore";
import { markPagesCompleted, MAX_BULK_PAGE_IDS } from "@/lib/progress";

/** A slow or hanging upload must not hold back the account's progress for longer than this. */
const UPLOAD_TIMEOUT_MS = 5000;

let inFlight: Promise<void> | null = null;

/** Uploads the stored guest completions once; never rejects. Concurrent calls share one upload. */
export function carryOverGuestProgress(): Promise<void> {
  if (!inFlight) {
    inFlight = upload().finally(() => {
      inFlight = null;
    });
  }
  return inFlight;
}

async function upload(): Promise<void> {
  const stored = readGuestCompletions();
  if (!stored || stored.size === 0) return;
  // Newest first, so a browser holding more than one upload allows keeps its latest work.
  const ids = [...stored.entries()]
    .sort((a, b) => (a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : 0))
    .map(([id]) => id);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);
  try {
    await markPagesCompleted(
      ids.slice(0, MAX_BULK_PAGE_IDS),
      controller.signal,
    );
    // Every id read goes, including any beyond the limit (only reachable in unusual browsers).
    removeGuestCompletions(ids);
  } catch {
    // Network error, expired session, server error or timeout: keep the copy, retry later.
  } finally {
    clearTimeout(timer);
  }
}
