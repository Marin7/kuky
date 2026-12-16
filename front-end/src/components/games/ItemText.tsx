import { useTranslation } from "react-i18next";
import {
  GAP,
  SORT_KINDS,
  completeItem,
  type Choice,
  type SortKind,
} from "@/lib/choiceSort";

/**
 * The text of a sorting item (specs 093, 094). Without a `choice`, a sentence's gap is drawn as a
 * blank (read as "hueco"); with one, the item is shown completed, the answer highlighted:
 * "**el** mapa", "Madrid **está** en España.".
 */
export function ItemText({
  kind,
  text,
  choice,
  form,
  highlightClass,
}: {
  kind: SortKind;
  text: string;
  choice?: Choice;
  /** The conjugated verb of an answered sentence. */
  form?: string;
  highlightClass?: string;
}) {
  const { t } = useTranslation();

  if (choice) {
    const c = completeItem(kind, text, choice, form);
    return (
      <>
        {c.before}
        <strong className={highlightClass}>{c.label}</strong>
        {c.after}
      </>
    );
  }

  const at =
    SORT_KINDS[kind].format === "GAP_SENTENCE" ? text.indexOf(GAP) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <span
        aria-hidden
        className="mx-0.5 inline-block w-[2.75em] border-b-2 border-current align-baseline"
      />
      <span className="sr-only"> {t("games.choiceSort.gap")} </span>
      {text.slice(at + GAP.length)}
    </>
  );
}
