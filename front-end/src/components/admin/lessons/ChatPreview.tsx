import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ChatContent, SceneContent } from "@/lib/pageBlocks";
import { Button } from "@/components/ui/button";
import { ChatBlockView } from "@/components/lessons/ChatBlockView";
import { SceneBlockView } from "@/components/lessons/SceneBlockView";

/** Try-it preview of a chat (spec 098) or a scene (spec 099) in the builder, checked in the browser. Reiniciar starts over. */
export function ChatPreview({
  activityId,
  content,
}: {
  activityId: string;
  content: ChatContent | SceneContent;
}) {
  const { t } = useTranslation();
  const [run, setRun] = useState(0);
  return (
    <div className="space-y-2">
      {"character" in content ? (
        <SceneBlockView key={run} activityId={activityId} content={content} />
      ) : (
        <ChatBlockView key={run} activityId={activityId} content={content} />
      )}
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
