import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ChatContent } from "@/lib/pageBlocks";
import { Button } from "@/components/ui/button";
import { ChatBlockView } from "@/components/lessons/ChatBlockView";

/** Try-it preview of a chat in the builder (spec 098), checked in the browser. Reiniciar starts over. */
export function ChatPreview({
  activityId,
  content,
}: {
  activityId: string;
  content: ChatContent;
}) {
  const { t } = useTranslation();
  const [run, setRun] = useState(0);
  return (
    <div className="space-y-2">
      <ChatBlockView key={run} activityId={activityId} content={content} />
      <div className="flex justify-center">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setRun((n) => n + 1)}
        >
          {t("pageBlocks.sortReset")}
        </Button>
      </div>
    </div>
  );
}
