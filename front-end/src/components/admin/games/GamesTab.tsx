import { ChoiceSortAdmin } from "./ChoiceSortAdmin";
import { GuessWordAdmin } from "./GuessWordAdmin";
import { LetterWheelAdmin } from "./LetterWheelAdmin";

/** Panel tab "Juegos": one section per game. */
export function GamesTab() {
  return (
    <div className="flex flex-col gap-10">
      <GuessWordAdmin />
      <LetterWheelAdmin />
      <ChoiceSortAdmin kind="GENDER" />
      <ChoiceSortAdmin kind="SER_ESTAR" />
    </div>
  );
}
