import { useTranslation } from "react-i18next";
import type { Tile } from "@/lib/guessWord";
import { cn } from "@/lib/utils";

interface Props {
  tiles: Tile[];
  /** Only once the round has ended: false where the letter was not found by the player. */
  found?: boolean[];
}

/** Splits the tiles into words (a hyphen stays with the word before it) so lines wrap between words. */
function groups(tiles: Tile[]): { tile: Tile; index: number }[][] {
  const out: { tile: Tile; index: number }[][] = [[]];
  tiles.forEach((tile, index) => {
    if (tile.kind === "SPACE") out.push([]);
    else out[out.length - 1].push({ tile, index });
  });
  return out.filter((g) => g.length > 0);
}

/** One tile per letter: empty with an underline while hidden, the letter once revealed. */
export function WordTiles({ tiles, found }: Props) {
  const { t } = useTranslation();
  const pattern = tiles
    .map((x) =>
      x.kind === "SPACE" ? " " : x.kind === "HYPHEN" ? "-" : (x.char ?? "_"),
    )
    .join(" ");
  return (
    <div
      role="img"
      aria-label={t("games.guessWord.tilesLabel", { pattern })}
      className="flex flex-wrap justify-center gap-x-[clamp(0.75rem,4vw,1.75rem)] gap-y-3 [perspective:600px]"
    >
      {groups(tiles).map((group, g) => (
        <div key={g} className="flex gap-[clamp(0.2rem,1vw,0.5rem)]">
          {group.map(({ tile, index }) =>
            tile.kind === "HYPHEN" ? (
              <span
                key={index}
                aria-hidden
                className="flex w-[clamp(0.6rem,2.5vw,1.25rem)] items-center justify-center font-display text-[clamp(1.1rem,4.5vw,2rem)] font-bold text-muted-foreground"
              >
                -
              </span>
            ) : (
              <span
                key={`${index}-${tile.char ?? ""}`}
                aria-hidden
                className={cn(
                  "flex h-[clamp(2.1rem,9vw,3.6rem)] w-[clamp(1.55rem,6.4vw,3rem)] items-center justify-center rounded-lg border-2 font-display text-[clamp(1.1rem,4.5vw,2rem)] font-bold uppercase",
                  tile.char
                    ? found && found[index] === false
                      ? "border-rose-300 bg-rose-50 text-rose-600 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
                      : "border-emerald-400 bg-emerald-50 text-emerald-900 motion-safe:animate-guess-reveal dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-100"
                    : "border-transparent border-b-foreground/40 bg-muted/60",
                )}
              >
                {tile.char ?? ""}
              </span>
            ),
          )}
        </div>
      ))}
    </div>
  );
}
