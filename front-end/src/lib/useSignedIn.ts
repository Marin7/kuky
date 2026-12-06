import { useEffect, useState } from "react";
import { getMe } from "@/lib/auth";

export type SignedInState = "unknown" | "signedIn" | "signedOut";

/**
 * Whether a visitor is signed in, checked on the client after mount (SSR rule: auth state is only
 * known in the browser). "unknown" until the check answers, so callers can avoid flashing UI.
 */
export function useSignedIn(): SignedInState {
  const [state, setState] = useState<SignedInState>("unknown");
  useEffect(() => {
    let alive = true;
    getMe()
      .then(() => alive && setState("signedIn"))
      .catch(() => alive && setState("signedOut"));
    return () => {
      alive = false;
    };
  }, []);
  return state;
}
