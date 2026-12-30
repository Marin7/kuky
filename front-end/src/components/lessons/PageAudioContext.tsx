import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { audioOf } from "@/lib/lessonAudio";

/**
 * Audio of one lesson page (spec 081). A single, lazily created audio element plays every clip of the
 * page, so at most one clip is ever audible. Buttons and sound icons (spec 097) `toggle` their clip (a second click while it plays
 * stops it); flip cards `play` theirs from the start when turned to the back. Muting stops playback at once and
 * makes both no-ops. Nothing starts by itself: `play()` is only ever called from a click/key handler,
 * or right after the check of an item just placed in an instant drag-and-drop activity (which also satisfies Safari/iOS's user-gesture rule). Mount it keyed by the shown page so every page,
 * revisit and reload starts unmuted; unmounting stops whatever plays. Nothing is stored.
 */
interface PageAudioValue {
  muted: boolean;
  /** Block whose clip is playing (also while it is still loading after the click). */
  playingKey: string | null;
  /** Block whose last play failed, for ~2 s. */
  failedKey: string | null;
  toggle: (key: string, url: string) => void;
  play: (key: string, url: string) => void;
  /** Loads a clip that a click or drop may play in a moment, once its answer is known. */
  prepare: (url: string) => void;
  stop: () => void;
  setMuted: (muted: boolean) => void;
}

const PageAudioContext = createContext<PageAudioValue | null>(null);

const FAILED_HINT_MS = 2000;

export function PageAudioProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const srcRef = useRef<string | null>(null);
  const playingRef = useRef<string | null>(null);
  const mutedRef = useRef(false);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [muted, setMutedState] = useState(false);

  const setPlaying = useCallback((key: string | null) => {
    playingRef.current = key;
    setPlayingKey(key);
  }, []);

  const fail = useCallback(
    (key: string | null) => {
      if (key && playingRef.current === key) setPlaying(null);
      if (key) setFailedKey(key);
    },
    [setPlaying],
  );

  const element = useCallback(() => {
    if (audioRef.current) return audioRef.current;
    const audio = new Audio();
    audio.preload = "auto";
    audio.addEventListener("ended", () => setPlaying(null));
    audio.addEventListener("error", () => fail(playingRef.current));
    audioRef.current = audio;
    return audio;
  }, [fail, setPlaying]);

  const stop = useCallback(() => {
    audioRef.current?.pause();
    setPlaying(null);
  }, [setPlaying]);

  const start = useCallback(
    (key: string, url: string) => {
      const audio = element();
      audio.pause();
      if (srcRef.current !== url) {
        srcRef.current = url;
        audio.src = url;
      } else {
        audio.currentTime = 0;
      }
      setFailedKey(null);
      setPlaying(key);
      const started = audio.play();
      // A newer click pausing this one rejects it with AbortError: that is not a failure.
      started?.catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (playingRef.current === key) fail(key);
      });
    },
    [element, fail, setPlaying],
  );

  const toggle = useCallback(
    (key: string, url: string) => {
      if (mutedRef.current) return;
      if (playingRef.current === key) {
        stop();
        return;
      }
      start(key, url);
    },
    [start, stop],
  );

  const play = useCallback(
    (key: string, url: string) => {
      if (mutedRef.current) return;
      start(key, url);
    },
    [start],
  );

  // Called inside the gesture itself: it readies the element for Safari/iOS and avoids a delay later.
  const prepare = useCallback(
    (url: string) => {
      if (mutedRef.current || srcRef.current === url) return;
      const audio = element();
      stop();
      srcRef.current = url;
      audio.src = url;
      audio.load();
    },
    [element, stop],
  );

  const setMuted = useCallback(
    (next: boolean) => {
      mutedRef.current = next;
      if (next) stop();
      setMutedState(next);
    },
    [stop],
  );

  useEffect(() => {
    if (!failedKey) return;
    const timer = setTimeout(() => setFailedKey(null), FAILED_HINT_MS);
    return () => clearTimeout(timer);
  }, [failedKey]);

  // Leaving the page (or the provider being remounted for another page) stops the clip.
  useEffect(
    () => () => {
      const audio = audioRef.current;
      if (!audio) return;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audioRef.current = null;
    },
    [],
  );

  const value = useMemo<PageAudioValue>(
    () => ({
      muted,
      playingKey,
      failedKey,
      toggle,
      play,
      prepare,
      stop,
      setMuted,
    }),
    [muted, playingKey, failedKey, toggle, play, prepare, stop, setMuted],
  );

  return (
    <PageAudioContext.Provider value={value}>
      {children}
    </PageAudioContext.Provider>
  );
}

/** The page's audio controls, or null outside a provider. */
export function usePageAudio(): PageAudioValue | null {
  return useContext(PageAudioContext);
}

/**
 * The audio of one block. Without a provider, a block id or a clip in its content,
 * `hasAudio` is false and the actions do nothing.
 */
export function useBlockAudio(
  blockId: string | undefined,
  content: { audioId?: string | null; audioVersion?: number } | undefined,
) {
  const ctx = useContext(PageAudioContext);
  const clip = audioOf(content);
  const hasAudio = !!ctx && !!clip && !!blockId;
  const url = clip?.url;
  return {
    hasAudio,
    playing: hasAudio && ctx.playingKey === blockId,
    failed: hasAudio && ctx.failedKey === blockId,
    muted: ctx?.muted ?? false,
    toggle: () => {
      if (hasAudio && url && blockId) ctx.toggle(blockId, url);
    },
    play: () => {
      if (hasAudio && url && blockId) ctx.play(blockId, url);
    },
  };
}
