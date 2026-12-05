/**
 * Tiny remark plugin (no dependency): a single newline inside a paragraph becomes a line break,
 * like remark-breaks. AI replies are plain text with one item per line ("86 Diamonds — $1.50"),
 * so without this the lines would collapse into one paragraph. Code blocks are left untouched;
 * "- item" / "1. item" lines still become lists through the normal markdown parser.
 */
type MdNode = { type: string; value?: string; children?: MdNode[] };

const SKIP = new Set(["code", "inlineCode", "html"]);

function splitText(node: MdNode): MdNode[] {
  const value = node.value ?? "";
  if (!value.includes("\n")) return [node];
  const out: MdNode[] = [];
  value.split(/\r?\n/).forEach((part, i) => {
    if (i > 0) out.push({ type: "break" });
    if (part) out.push({ type: "text", value: part });
  });
  return out;
}

function visit(node: MdNode): void {
  if (!node.children || SKIP.has(node.type)) return;
  const next: MdNode[] = [];
  for (const child of node.children) {
    if (child.type === "text") {
      next.push(...splitText(child));
    } else {
      visit(child);
      next.push(child);
    }
  }
  node.children = next;
}

export function remarkBreaks() {
  return (tree: unknown) => {
    visit(tree as MdNode);
  };
}
