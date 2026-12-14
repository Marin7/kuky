import { GuessWordAdmin } from "./GuessWordAdmin";

/** Panel tab "Juegos": one section per game. Today only "Adivina la palabra". */
export function GamesTab() {
  return (
    <div className="flex flex-col gap-8">
      <GuessWordAdmin />
    </div>
  );
}
