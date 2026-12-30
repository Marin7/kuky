import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SCENE_CHARACTERS, type SceneContent } from "@/lib/pageBlocks";
import { SceneCharacter } from "@/components/lessons/SceneCharacter";
import {
  ConversationEditor,
  type ConversationEditorProps,
} from "./ConversationEditor";

/** Edits a face-to-face scene (spec 099): a conversation with one of the course's characters. */
export function SceneEditor({
  initial,
  onSave,
  ...rest
}: ConversationEditorProps<SceneContent>) {
  const { t } = useTranslation();
  const [character, setCharacter] = useState(initial.character);
  return (
    <ConversationEditor
      {...rest}
      initial={initial}
      speakerDirty={character !== initial.character}
      onSave={(value) => onSave({ ...value, character })}
      speaker={
        <fieldset className="space-y-1.5">
          <legend className="text-sm font-medium">
            {t("pageBlocks.sceneCharacterLabel")}
          </legend>
          <div className="flex flex-wrap gap-2">
            {SCENE_CHARACTERS.map((name) => (
              <label
                key={name}
                className="flex w-24 cursor-pointer flex-col items-center overflow-hidden rounded-md border bg-card text-sm has-checked:border-primary has-checked:ring-2 has-checked:ring-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-ring"
              >
                <span className="flex w-full justify-center bg-[#dcebf5] pt-1.5">
                  <SceneCharacter name={name} className="h-20" />
                </span>
                <span className="flex items-center gap-1.5 py-1.5">
                  <input
                    type="radio"
                    name={`scene-character-${rest.activityId}`}
                    value={name}
                    checked={character === name}
                    onChange={() => setCharacter(name)}
                    className="h-4 w-4 accent-primary"
                  />
                  {name}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      }
    />
  );
}
