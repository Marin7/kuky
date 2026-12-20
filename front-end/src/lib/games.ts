// The games of the site (specs 091–095). A game's rules are code (on the server); only its
// instances are data. This static catalog is where a future games API would plug in.
import gamesIcon from "@/assets/games/games.svg";
import genderSortIcon from "@/assets/games/gender-sort.svg";
import serEstarIcon from "@/assets/games/ser-estar.svg";
import oddOneOutIcon from "@/assets/games/odd-one-out.svg";
import guessWordIcon from "@/assets/games/guess-word.svg";
import letterWheelIcon from "@/assets/games/letter-wheel.svg";

import { getChoiceSortSets, type SortKind } from "@/lib/choiceSort";
import { getGuessWords } from "@/lib/guessWord";
import { getLetterWheels } from "@/lib/letterWheel";
import { getOddOneOutSets } from "@/lib/oddOneOut";

export { gamesIcon };

type GameKey =
  | "guessWord"
  | "letterWheel"
  | "genderSort"
  | "serEstar"
  | "oddOneOut";

export interface GameInfo {
  slug:
    | "adivina-la-palabra"
    | "rueda-de-letras"
    | "el-o-la"
    | "ser-o-estar"
    | "el-intruso";
  kind: "GUESS_WORD" | "LETTER_WHEEL" | SortKind | "ODD_ONE_OUT";
  icon: string;
  nameKey: `games.${GameKey}.name`;
  descriptionKey: `games.${GameKey}.description`;
  howToKey: `games.${GameKey}.howTo`;
}

export const GAMES: readonly GameInfo[] = [
  {
    slug: "adivina-la-palabra",
    kind: "GUESS_WORD",
    icon: guessWordIcon,
    nameKey: "games.guessWord.name",
    descriptionKey: "games.guessWord.description",
    howToKey: "games.guessWord.howTo",
  },
  {
    slug: "rueda-de-letras",
    kind: "LETTER_WHEEL",
    icon: letterWheelIcon,
    nameKey: "games.letterWheel.name",
    descriptionKey: "games.letterWheel.description",
    howToKey: "games.letterWheel.howTo",
  },
  {
    slug: "el-o-la",
    kind: "GENDER",
    icon: genderSortIcon,
    nameKey: "games.genderSort.name",
    descriptionKey: "games.genderSort.description",
    howToKey: "games.genderSort.howTo",
  },
  {
    slug: "ser-o-estar",
    kind: "SER_ESTAR",
    icon: serEstarIcon,
    nameKey: "games.serEstar.name",
    descriptionKey: "games.serEstar.description",
    howToKey: "games.serEstar.howTo",
  },
  {
    slug: "el-intruso",
    kind: "ODD_ONE_OUT",
    icon: oddOneOutIcon,
    nameKey: "games.oddOneOut.name",
    descriptionKey: "games.oddOneOut.description",
    howToKey: "games.oddOneOut.howTo",
  },
];

export const gameBySlug = (slug: GameInfo["slug"]): GameInfo =>
  GAMES.find((g) => g.slug === slug) as GameInfo;

/** The ids of everything that can be played in a game (its words, wheels or sets). */
export async function getGameRoundIds(
  kind: GameInfo["kind"],
): Promise<string[]> {
  const items: { id: string }[] =
    kind === "GUESS_WORD"
      ? await getGuessWords()
      : kind === "LETTER_WHEEL"
        ? await getLetterWheels()
        : kind === "ODD_ONE_OUT"
          ? await getOddOneOutSets()
          : await getChoiceSortSets(kind);
  return items.map((i) => i.id);
}
