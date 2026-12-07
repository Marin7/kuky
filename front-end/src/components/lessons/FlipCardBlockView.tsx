import { useState } from "react";
import { useTranslation } from "react-i18next";
import { lessonImageUrl } from "@/lib/lessonImages";
import {
  DEFAULT_FLIP_CARD,
  type ButtonSize,
  type FlipCardContent,
  type FlipCardPicture,
} from "@/lib/pageBlocks";
import { AudioMark } from "./AudioMark";
import { COLOR_CLASSES } from "./ButtonBlockView";
import { FlipCardIcon } from "./FlipCardIcon";
import { useBlockAudio } from "./PageAudioContext";
import { useReportActivityDone } from "./PageCompletionContext";
import { useContentLanguage } from "./LessonLanguageContext";
import { langAttr, pick, type Translations } from "@/lib/translations";

// Square cards: both sides share the size, so a row of cards looks even. Full class strings so
// Tailwind can see them; never wider than the column (or the screen).
const SIZE_CLASSES: Record<ButtonSize, string> = {
  SMALL: "h-36 w-36",
  MEDIUM: "h-52 w-52",
  LARGE: "h-68 w-68",
};
const ICON_CLASSES: Record<ButtonSize, string> = {
  SMALL: "h-10 w-10",
  MEDIUM: "h-14 w-14",
  LARGE: "h-20 w-20",
};
const TEXT_CLASSES: Record<ButtonSize, string> = {
  SMALL: "text-sm",
  MEDIUM: "text-base",
  LARGE: "text-lg",
};

function Picture({ side }: { side: FlipCardPicture }) {
  return (
    <img
      src={lessonImageUrl(side.imageId, side.version ?? 1)}
      alt=""
      loading="lazy"
      decoding="async"
      // Shown whole, never cropped or stretched.
      className="min-h-0 w-full flex-1 object-contain"
    />
  );
}

/**
 * A flip card (spec 080): clicking (or Enter/Space) turns it around in place to show its back, and
 * again to show its front. The first turn reports the card as done to the page's completion gate
 * (signed-in learners' Continuar); turning it back never undoes that. Outside a completion
 * provider (builder, signed-out pages, preview) nothing is reported. Nothing is stored: a reload or
 * a new visit starts on the front again. Unknown colour/size fall back to the defaults. A card with a
 * clip (spec 081) plays it from the start on every turn, in either direction, inside a PageAudioProvider.
 */
export function FlipCardBlockView({
  id,
  content,
  translations,
}: {
  id: string;
  content: FlipCardContent;
  /** Spec 082: the front label and back text in the visitor's lesson language. */
  translations?: Translations | null;
}) {
  const { t } = useTranslation();
  const lang = useContentLanguage();
  const [showingBack, setShowingBack] = useState(false);
  const [turnedOnce, setTurnedOnce] = useState(false);
  useReportActivityDone(id, turnedOnce);
  const audio = useBlockAudio(id, content);

  const size = SIZE_CLASSES[content.size]
    ? content.size
    : DEFAULT_FLIP_CARD.size;
  const color =
    COLOR_CLASSES[content.color] ?? COLOR_CLASSES[DEFAULT_FLIP_CARD.color];
  const { front: originalFront, back: originalBack } = content;
  const label = pick(translations, lang, "label", originalFront.label ?? "");
  const text =
    originalBack.kind === "TEXT"
      ? pick(translations, lang, "text", originalBack.text ?? "")
      : null;
  const front = { ...originalFront, label: label.value };
  const back = text ? { ...originalBack, text: text.value } : originalBack;
  const name =
    front.label ||
    (front.kind === "IMAGE" ? front.alt : "") ||
    t("lessonView.flipCard.name");
  const backText = back.kind === "TEXT" ? back.text : back.alt;

  const turn = () => {
    audio.play();
    setShowingBack((b) => !b);
    setTurnedOnce(true);
  };

  return (
    <div className="my-4 flex justify-center">
      <button
        type="button"
        onClick={turn}
        aria-pressed={showingBack}
        aria-label={
          audio.hasAudio ? name + t("lessonView.audio.hasAudio") : name
        }
        title={t("lessonView.flipCard.hint")}
        className={`group relative max-w-full shrink-0 rounded-xl perspective-[1000px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${SIZE_CLASSES[size]}`}
      >
        <span
          className={`relative block h-full w-full transition-transform duration-400 transform-3d motion-reduce:transition-none ${
            showingBack ? "rotate-y-180" : ""
          }`}
        >
          {/* Front */}
          <span
            aria-hidden="true"
            className={`absolute inset-0 flex flex-col items-center justify-center gap-2 overflow-hidden rounded-xl p-3 shadow-md backface-hidden ${color}`}
          >
            {front.kind === "ICON" ? (
              <FlipCardIcon icon={front.icon} className={ICON_CLASSES[size]} />
            ) : (
              <Picture side={front} />
            )}
            {audio.hasAudio && (
              <AudioMark
                playing={audio.playing}
                failed={audio.failed}
                className="absolute right-2 top-2"
              />
            )}
            {front.label && (
              <span
                lang={langAttr(label.lang)}
                className={`break-words text-center font-semibold leading-tight ${TEXT_CLASSES[size]}`}
              >
                {front.label}
              </span>
            )}
          </span>
          {/* Back */}
          <span
            aria-hidden="true"
            className="absolute inset-0 flex rotate-y-180 flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-border bg-card p-3 text-card-foreground shadow-md backface-hidden"
          >
            {back.kind === "TEXT" ? (
              <span
                lang={text ? langAttr(text.lang) : undefined}
                className={`break-words text-center leading-snug ${TEXT_CLASSES[size]}`}
              >
                {back.text}
              </span>
            ) : (
              <Picture side={back} />
            )}
            {audio.hasAudio && (
              <AudioMark
                playing={audio.playing}
                failed={audio.failed}
                className="absolute right-2 top-2"
              />
            )}
          </span>
        </span>
      </button>
      {/* What the turned card shows, read out once it is turned. */}
      <span className="sr-only" aria-live="polite">
        {showingBack
          ? t("lessonView.flipCard.showingBack", { content: backText })
          : ""}
      </span>
    </div>
  );
}
