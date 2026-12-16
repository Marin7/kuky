// The games of the site (specs 091–093). A game's rules are code (on the server); only its
// instances are data. This static catalog is where a future games API would plug in.
import gamesIcon from "@/assets/games/games.svg";
import genderSortIcon from "@/assets/games/gender-sort.svg";
import guessWordIcon from "@/assets/games/guess-word.svg";
import letterWheelIcon from "@/assets/games/letter-wheel.svg";

export { gamesIcon };

type GameKey = "guessWord" | "letterWheel" | "genderSort";

export interface GameInfo {
  slug: "adivina-la-palabra" | "rueda-de-letras" | "el-o-la";
  kind: "GUESS_WORD" | "LETTER_WHEEL" | "GENDER_SORT";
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
    kind: "GENDER_SORT",
    icon: genderSortIcon,
    nameKey: "games.genderSort.name",
    descriptionKey: "games.genderSort.description",
    howToKey: "games.genderSort.howTo",
  },
];

export const gameBySlug = (slug: GameInfo["slug"]): GameInfo =>
  GAMES.find((g) => g.slug === slug) as GameInfo;
