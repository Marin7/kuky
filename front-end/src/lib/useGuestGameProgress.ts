// Progress in the games of a signed-out visitor, kept only in this browser (like the lesson pages
// of spec 096). Signed-in accounts have no games progress: nothing is recorded or shown for them.
import { useEffect, useState } from "react";
import {
  addGuestGameCompletion,
  isGuestStorageUsable,
  readGuestGameCompletions,
} from "@/lib/guestProgressStore";
import { useSignedIn } from "@/lib/useSignedIn";

/**
 * The rounds (word, wheel or set ids, of every game) completed in this browser; `null` while the
 * sign-in check is pending, for signed-in visitors, and when the browser cannot store anything —
 * no progress is shown then.
 */
export function useGuestGameProgress(): ReadonlySet<string> | null {
  const signedIn = useSignedIn();
  const [ids, setIds] = useState<ReadonlySet<string> | null>(null);
  useEffect(() => {
    setIds(
      signedIn === "signedOut" && isGuestStorageUsable()
        ? new Set(readGuestGameCompletions()?.keys() ?? [])
        : null,
    );
  }, [signedIn]);
  return ids;
}

/**
 * Records the word, wheel or set as completed once `completed` is true, for signed-out visitors
 * only. A round that ends before the sign-in check answers is recorded when it does.
 */
export function useRecordGameCompletion(id: string, completed: boolean): void {
  const signedIn = useSignedIn();
  useEffect(() => {
    if (completed && signedIn === "signedOut") addGuestGameCompletion(id);
  }, [id, completed, signedIn]);
}
