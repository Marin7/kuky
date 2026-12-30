import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CHAT_CONTACT_MAX_LENGTH, type ChatContent } from "@/lib/pageBlocks";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ConversationEditor,
  type ConversationEditorProps,
} from "./ConversationEditor";

/** Edits a chat (spec 098): a conversation with a contact of any name. */
export function ChatEditor({
  initial,
  onSave,
  ...rest
}: ConversationEditorProps<ChatContent>) {
  const { t } = useTranslation();
  const [contact, setContact] = useState(initial.contact);
  return (
    <ConversationEditor
      {...rest}
      initial={initial}
      speakerDirty={contact !== initial.contact}
      onSave={(value) => onSave({ ...value, contact })}
      speaker={
        <div className="space-y-1.5">
          <Label htmlFor="chat-contact">
            {t("pageBlocks.chatContactLabel")}
          </Label>
          <Input
            id="chat-contact"
            value={contact}
            maxLength={CHAT_CONTACT_MAX_LENGTH}
            onChange={(e) => setContact(e.target.value)}
          />
        </div>
      }
    />
  );
}
