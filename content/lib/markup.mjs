// Small text markup <-> the app's rich-text document.
// Lines: "## heading", "### small heading", "- bullet", "1. numbered", anything else = paragraph.
// Inline: **bold**, *italic*, ***both***, [label](https://… or /path).
function inline(s) {
  const out = [];
  const push = (text, marks) => text && out.push(marks?.length ? { type: "text", text, marks } : { type: "text", text });
  const re = /\*\*\*(.+?)\*\*\*|\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (const m of s.matchAll(re)) {
    push(s.slice(last, m.index));
    if (m[1]) push(m[1], [{ type: "bold" }, { type: "italic" }]);
    else if (m[2]) push(m[2], [{ type: "bold" }]);
    else if (m[3]) push(m[3], [{ type: "italic" }]);
    else push(m[4], [{ type: "link", attrs: { href: m[5] } }]);
    last = m.index + m[0].length;
  }
  push(s.slice(last));
  return out;
}
const para = (s) => ({ type: "paragraph", content: inline(s) });

export function toDoc(markup) {
  const content = [];
  for (const line of markup.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const h = line.match(/^(#{2,3}) (.*)$/), li = line.match(/^(-|\d+\.) (.*)$/);
    if (h) content.push({ type: "heading", attrs: { level: h[1].length }, content: inline(h[2]) });
    else if (li) {
      const type = li[1] === "-" ? "bulletList" : "orderedList", item = { type: "listItem", content: [para(li[2])] };
      const prev = content.at(-1);
      if (prev?.type === type) prev.content.push(item);
      else content.push({ type, content: [item] });
    } else content.push(para(line));
  }
  return { type: "doc", content };
}

const inl = (nodes = []) => nodes.map((n) => {
  if (n.type !== "text") return "\u0000";
  const m = (n.marks ?? []).map((x) => x.type), link = n.marks?.find((x) => x.type === "link");
  if (link) return `[${n.text}](${link.attrs.href})`;
  const w = m.includes("bold") ? (m.includes("italic") ? "***" : "**") : m.includes("italic") ? "*" : "";
  return w + n.text + w;
}).join("");

/** The markup of a document, or null when the markup cannot express it exactly. */
export function toMarkup(doc) {
  const lines = doc.content.flatMap((n) =>
    n.type === "heading" ? ["#".repeat(n.attrs.level) + " " + inl(n.content)]
    : n.type === "paragraph" ? [inl(n.content)]
    : (n.content ?? []).map((li, i) => (n.type === "bulletList" ? "- " : `${i + 1}. `) + inl(li.content?.[0]?.content)));
  const s = lines.join("\n");
  return stable(toDoc(s)) === stable(doc) ? s : null;
}
/** JSON with sorted keys, for comparisons. */
export const stable = (v) => JSON.stringify(v, (_, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
