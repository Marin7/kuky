// The games of the site (spec 091, spec 092). A game's rules are code (on the server); only its
// instances are data. This static catalog is where a future games API would plug in.
import gamesIcon from "@/assets/games/games.svg";
import guessWordIcon from "@/assets/games/guess-word.svg";
import letterWheelIcon from "@/assets/games/letter-wheel.svg";

export { gamesIcon };

type GameKey = "guessWord" | "letterWheel";

export interface GameInfo {
  slug: "adivina-la-palabra" | "rueda-de-letras";
  kind: "GUESS_WORD" | "LETTER_WHEEL";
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
];

export const gameBySlug = (slug: GameInfo["slug"]): GameInfo =>
  GAMES.find((g) => g.slug === slug) as GameInfo;
