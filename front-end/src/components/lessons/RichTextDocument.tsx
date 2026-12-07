import type { ReactNode } from "react";
import {
  isSafeHref,
  type RichTextDoc,
  type RichTextNode,
} from "@/lib/pageBlocks";

// Renders a rich-text document through React elements only (never injected HTML). The server
// already normalized the document; this re-checks link targets as defence in depth and renders
// anything unexpected as plain text.

function renderText(node: RichTextNode, key: number): ReactNode {
  let out: ReactNode = node.text ?? "";
  for (const mark of node.marks ?? []) {
    if (mark.type === "bold") out = <strong>{out}</strong>;
    else if (mark.type === "italic") out = <em>{out}</em>;
    else if (mark.type === "link" && isSafeHref(mark.attrs?.href)) {
      const href = mark.attrs!.href!.trim();
      const external = !href.startsWith("/");
      const newTab = external && /^https?:/i.test(href);
      out = (
        <a
          href={href}
          className="text-primary underline underline-offset-2 hover:opacity-80"
          {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {out}
        </a>
      );
    }
  }
  return <span key={key}>{out}</span>;
}

function renderInline(nodes: RichTextNode[] | undefined): ReactNode[] {
  return (nodes ?? []).map((n, i) => {
    if (n.type === "text") return renderText(n, i);
    if (n.type === "hardBreak") return <br key={i} />;
    return null;
  });
}

function renderBlock(node: RichTextNode, key: number): ReactNode {
  switch (node.type) {
    case "paragraph":
      return <p key={key}>{renderInline(node.content)}</p>;
    case "heading":
      return node.attrs?.level === 3 ? (
        <h4 key={key} className="font-display text-lg font-semibold">
          {renderInline(node.content)}
        </h4>
      ) : (
        <h3 key={key} className="font-display text-xl font-semibold">
          {renderInline(node.content)}
        </h3>
      );
    case "bulletList":
      return (
        <ul key={key} className="list-disc space-y-1 pl-6">
          {renderItems(node.content)}
        </ul>
      );
    case "orderedList":
      return (
        <ol key={key} className="list-decimal space-y-1 pl-6">
          {renderItems(node.content)}
        </ol>
      );
    default:
      return null;
  }
}

function renderItems(items: RichTextNode[] | undefined): ReactNode[] {
  return (items ?? []).map((item, i) => (
    <li key={i} className="space-y-1">
      {(item.content ?? []).map(renderBlock)}
    </li>
  ));
}

export function RichTextDocument({
  doc,
  lang,
}: {
  doc: RichTextDoc;
  /** Set when the document is a translation (spec 082). */
  lang?: string;
}) {
  return (
    <div lang={lang} className="space-y-3 break-words [&_a]:break-all">
      {(doc.content ?? []).map(renderBlock)}
    </div>
  );
}
