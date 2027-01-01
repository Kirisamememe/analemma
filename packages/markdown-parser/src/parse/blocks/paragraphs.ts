import type { SyntaxNode } from "@lezer/common";
import type { BlockContent, Heading, Paragraph } from "mdast";

import { directiveHeader } from "../../syntax/directives";
import type { ParseContext } from "../context";
import { readInline } from "../inline/read-inline";

/** 箇条書きの中のタスクを読む位置。 */
type TaskContext = ParseContext & {
  /** 項目の最初のブロックか。 */
  readonly first: boolean;
};

const DEPTH: Readonly<Record<string, Heading["depth"]>> = {
  ATXHeading1: 1,
  ATXHeading2: 2,
  ATXHeading3: 3,
  ATXHeading4: 4,
  ATXHeading5: 5,
  ATXHeading6: 6,
  SetextHeading1: 1,
  SetextHeading2: 2,
};

/** 見出し記号に囲まれた本文と、見出しのレベルを読む。 */
export const readHeading = (
  node: SyntaxNode,
  context: ParseContext,
): Heading => {
  const [first, last] = node.getChildren("HeaderMark");
  const setext = node.name.startsWith("Setext");
  const start = setext ? node.from : (first?.to ?? node.from);

  const end = setext
    ? Math.max(start, context.lineStart(first?.from ?? node.to) - 1)
    : (last?.from ?? node.to);

  const text = context.text(start, end);
  const from = start + (/^[\t ]*/v.exec(text)?.[0].length ?? 0);
  const to = Math.max(from, end - (/[\t ]*$/v.exec(text)?.[0].length ?? 0));

  return {
    type: "heading",
    depth: DEPTH[node.name] ?? 1,
    children: readInline(node, { ...context, from, to }),
    position: context.position(node.from, node.to),
  };
};

/** directive の1行と、角括弧に書かれた本文を読む。 */
export const readDirective = (
  node: SyntaxNode,
  context: ParseContext,
): BlockContent => {
  const header = directiveHeader(node, context.text);
  const position = context.position(node.from, node.to);

  if (node.name === "DirectiveFence") {
    return header.name === ""
      ? {
          type: "paragraph",
          children: [
            { type: "text", value: context.text(node.from, node.to), position },
          ],
          position,
        }
      : { type: "containerDirective", ...header, children: [], position };
  }

  const label = node.getChild("DirectiveLabel");

  return {
    type: "leafDirective",
    ...header,
    children:
      label === null
        ? []
        : readInline(label, {
            ...context,
            from: label.from + 1,
            to: label.to - 1,
          }),
    position,
  };
};

/** タスクのチェックと本文を、記号が書かれた段落の位置で読む。 */
export const readTask = (node: SyntaxNode, context: TaskContext): Paragraph => {
  const mark = node.getChild("TaskMarker");
  const from = mark?.to ?? node.from;
  const checked = context.text(node.from + 1, from - 1).toLowerCase() === "x";
  const start = context.first ? Math.min(from + 1, node.to) : from;
  const children = readInline(node, { ...context, from: start, to: node.to });

  return {
    type: "paragraph",
    position: context.position(context.first ? start : node.from, node.to),
    children: context.first
      ? children
      : [
          {
            type: "text",
            value: "",
            data: {
              hName: "input",
              hProperties: { type: "checkbox", disabled: true, checked },
              hChildren: [],
            },
            position: context.position(node.from, from),
          },
          ...children,
        ],
  };
};
