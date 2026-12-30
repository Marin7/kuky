import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  Link2,
  Link2Off,
  List,
  ListOrdered,
} from "lucide-react";
import {
  TEXT_BLOCK_MAX_LENGTH,
  hasVisibleText,
  isSafeHref,
  visibleLength,
  type BlockAudioRef,
  type RichTextDoc,
} from "@/lib/pageBlocks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AudioAttachmentField,
  type AttachedAudio,
} from "./AudioAttachmentField";

const EMPTY_DOC: RichTextDoc = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

interface Props {
  /** The block's saved document, or null for a new block. */
  initial: (RichTextDoc & BlockAudioRef) | null;
  saving: boolean;
  error: string | null;
  onSave: (doc: RichTextDoc & BlockAudioRef) => void;
  onCancel: () => void;
  /** Reports whether the text or its clip differs from what was loaded (unsaved changes). */
  onDirtyChange: (dirty: boolean) => void;
}

export function TextBlockEditor({
  initial,
  saving,
  error,
  onSave,
  onCancel,
  onDirtyChange,
}: Props) {
  const { t } = useTranslation();
  const baseline = useRef<string>("");
  const [length, setLength] = useState(0);
  const [blank, setBlank] = useState(true);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkError, setLinkError] = useState(false);
  const [textDirty, setTextDirty] = useState(false);
  // The clip lives beside the document, never in it: TipTap only gets the text.
  const [audio, setAudio] = useState<AttachedAudio>({
    audioId: initial?.audioId ?? null,
    audioVersion: initial?.audioVersion,
  });

  const editor = useEditor({
    // The app is server-rendered; the editor only exists on the client.
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        underline: false,
        link: { openOnClick: false, autolink: false, defaultProtocol: "https" },
      }),
    ],
    content: initial
      ? { type: initial.type, content: initial.content }
      : EMPTY_DOC,
    editorProps: {
      attributes: {
        class:
          "min-h-40 rounded-b-md border border-t-0 bg-background px-3 py-2 focus:outline-none " +
          "[&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:font-display [&_h3]:text-lg [&_h3]:font-semibold " +
          "[&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_a]:text-primary [&_a]:underline " +
          "[&_p]:my-2 break-words",
      },
    },
    onCreate: ({ editor: e }) => {
      baseline.current = JSON.stringify(e.getJSON());
      sync(e.getJSON() as RichTextDoc);
    },
    onUpdate: ({ editor: e }) => {
      const json = e.getJSON();
      setTextDirty(JSON.stringify(json) !== baseline.current);
      sync(json as RichTextDoc);
    },
  });

  function sync(doc: RichTextDoc) {
    setLength(visibleLength(doc));
    setBlank(!hasVisibleText(doc));
  }

  const dirty = textDirty || audio.audioId !== (initial?.audioId ?? null);
  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  // Leaving edit mode (save, cancel, navigation) clears the unsaved flag.
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  if (!editor) return null;

  const tooLong = length > TEXT_BLOCK_MAX_LENGTH;

  const openLink = () => {
    setLinkError(false);
    setLinkUrl(editor.getAttributes("link").href ?? "");
    setLinkOpen(true);
  };

  const applyLink = () => {
    const url = linkUrl.trim();
    if (!isSafeHref(url)) {
      setLinkError(true);
      return;
    }
    if (editor.state.selection.empty && !editor.isActive("link")) {
      editor
        .chain()
        .focus()
        .insertContent({
          type: "text",
          text: url,
          marks: [{ type: "link", attrs: { href: url } }],
        })
        .run();
    } else {
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: url })
        .run();
    }
    setLinkOpen(false);
  };

  const removeLink = () => {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    setLinkOpen(false);
  };

  const tool = (
    label: string,
    active: boolean,
    onClick: () => void,
    icon: React.ReactNode,
  ) => (
    <Button
      type="button"
      variant={active ? "secondary" : "ghost"}
      size="icon"
      className="h-8 w-8"
      aria-label={label}
      aria-pressed={active}
      title={label}
      onClick={onClick}
    >
      {icon}
    </Button>
  );

  return (
    <div className="space-y-3">
      <div>
        <div
          role="toolbar"
          className="flex flex-wrap items-center gap-1 rounded-t-md border bg-muted/40 p-1"
        >
          {tool(
            t("pageBlocks.toolbar.bold"),
            editor.isActive("bold"),
            () => editor.chain().focus().toggleBold().run(),
            <Bold className="h-4 w-4" />,
          )}
          {tool(
            t("pageBlocks.toolbar.italic"),
            editor.isActive("italic"),
            () => editor.chain().focus().toggleItalic().run(),
            <Italic className="h-4 w-4" />,
          )}
          {tool(
            t("pageBlocks.toolbar.heading"),
            editor.isActive("heading", { level: 2 }),
            () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
            <Heading2 className="h-4 w-4" />,
          )}
          {tool(
            t("pageBlocks.toolbar.subheading"),
            editor.isActive("heading", { level: 3 }),
            () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
            <Heading3 className="h-4 w-4" />,
          )}
          {tool(
            t("pageBlocks.toolbar.bulletList"),
            editor.isActive("bulletList"),
            () => editor.chain().focus().toggleBulletList().run(),
            <List className="h-4 w-4" />,
          )}
          {tool(
            t("pageBlocks.toolbar.orderedList"),
            editor.isActive("orderedList"),
            () => editor.chain().focus().toggleOrderedList().run(),
            <ListOrdered className="h-4 w-4" />,
          )}
          {tool(
            t("pageBlocks.toolbar.link"),
            editor.isActive("link"),
            openLink,
            <Link2 className="h-4 w-4" />,
          )}
          {editor.isActive("link") &&
            tool(
              t("pageBlocks.toolbar.removeLink"),
              false,
              removeLink,
              <Link2Off className="h-4 w-4" />,
            )}
        </div>
        {linkOpen && (
          <div className="space-y-1 border border-t-0 bg-muted/20 p-2">
            <div className="flex gap-2">
              <Input
                value={linkUrl}
                autoFocus
                aria-label={t("pageBlocks.toolbar.linkPrompt")}
                placeholder="https://… · /cursos"
                onChange={(e) => {
                  setLinkUrl(e.target.value);
                  setLinkError(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    applyLink();
                  }
                }}
              />
              <Button type="button" size="sm" onClick={applyLink}>
                OK
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setLinkOpen(false)}
              >
                {t("pageBlocks.cancel")}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {t("pageBlocks.toolbar.linkPrompt")}
            </p>
            {linkError && (
              <p className="text-xs text-destructive">
                {t("pageBlocks.toolbar.linkInvalid")}
              </p>
            )}
          </div>
        )}
        <EditorContent editor={editor} />
      </div>

      <p
        className={`text-xs ${tooLong ? "text-destructive" : "text-muted-foreground"}`}
      >
        {t("pageBlocks.characters", {
          count: length,
          max: TEXT_BLOCK_MAX_LENGTH,
        })}
      </p>
      <AudioAttachmentField
        value={audio}
        onChange={setAudio}
        hint={t("lessonAudio.itemHint")}
      />

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          {t("pageBlocks.cancel")}
        </Button>
        <Button
          type="button"
          disabled={saving || blank || tooLong}
          onClick={() =>
            onSave({
              ...(editor.getJSON() as RichTextDoc),
              audioId: audio.audioId,
            })
          }
        >
          {saving ? t("pageBlocks.saving") : t("pageBlocks.save")}
        </Button>
      </div>
    </div>
  );
}
