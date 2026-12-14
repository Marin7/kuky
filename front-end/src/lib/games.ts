// The games of the site (specs/091-guess-word-game). A game's rules are code (on the server);
// only its instances are data. This static catalog is where a future games API would plug in.
import gamesIcon from "@/assets/games/games.svg";
import guessWordIcon from "@/assets/games/guess-word.svg";

export { gamesIcon };

export interface GameInfo {
  slug: "adivina-la-palabra";
  kind: "GUESS_WORD";
  icon: string;
  nameKey: "games.guessWord.name";
  descriptionKey: "games.guessWord.description";
  howToKey: "games.guessWord.howTo";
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
];
