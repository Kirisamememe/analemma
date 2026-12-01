import type { Line, MarkdownConfig } from "@lezer/markdown";

import { inlineParser } from "./inline-parser";

const DEFINITION_START = /^\[\^[^\s\]]+\]:/v;
const REFERENCE = /^\[\^[^\s\]]+\]/v;
const CONTINUATION_INDENT = 4;
const OPENING_BRACKET = 91;
const CARET = 94;

const labelAt = (line: Line): string | undefined =>
  line.indent < line.baseIndent + CONTINUATION_INDENT
    ? DEFINITION_START.exec(line.text.slice(line.pos))?.[0]
    : undefined;

/** 脚注の参照(`[^名前]`)と、脚注の定義(`[^名前]: 中身`)を読む拡張。 */
export const footnotes: MarkdownConfig = {
  defineNodes: [
    {
      name: "FootnoteDefinition",
      block: true,
      composite: (_cx, line) => {
        if (
          line.indent < line.baseIndent + CONTINUATION_INDENT &&
          line.next > -1
        ) {
          return false;
        }

        line.moveBaseColumn(line.baseIndent + CONTINUATION_INDENT);

        return true;
      },
    },
    { name: "FootnoteLabel" },
    { name: "FootnoteReference" },
  ],
  parseBlock: [
    {
      name: "FootnoteDefinition",
      before: "LinkReference",
      endLeaf: (_cx, line) => labelAt(line) !== undefined,
      parse: (cx, line) => {
        const label = labelAt(line);

        if (label === undefined) {
          return false;
        }

        const start = cx.lineStart + line.pos;

        cx.startComposite("FootnoteDefinition", line.pos, CONTINUATION_INDENT);
        cx.addElement(cx.elt("FootnoteLabel", start, start + label.length));
        line.moveBase(line.pos + label.length);

        return null;
      },
    },
  ],
  parseInline: [
    inlineParser({
      name: "FootnoteReference",
      before: "Link",
      read: ({ cx, next, pos }) => {
        const reference =
          next === OPENING_BRACKET && cx.char(pos + 1) === CARET
            ? REFERENCE.exec(cx.slice(pos, cx.end))?.[0]
            : undefined;

        return reference === undefined
          ? -1
          : cx.addElement(
              cx.elt("FootnoteReference", pos, pos + reference.length),
            );
      },
    }),
  ],
};
