import type { SyntaxNode } from "@lezer/common";
import type { Link, PhrasingContent, Text } from "mdast";

import { literalText } from "../../syntax/blocks/literal-text";
import { decodeText } from "../../syntax/inline/decode-text";
import { footnoteTarget } from "../../syntax/inline/references";
import type { ParseContext } from "../context";

/** インライン記法を読む本文と、その範囲。 */
export type InlineContext = Pick<
  ParseContext,
  "text" | "lineStart" | "definitions"
> &
  Partial<Pick<ParseContext, "position">> & {
    /** 読む範囲の始まり。 */
    readonly from?: number;
    /** 読む範囲の終わり。 */
    readonly to?: number;
    /** リンクの文字の中を読んでいるか。 */
    readonly inLink?: boolean;
    /** 表のセルの中を読んでいるか。 */
    readonly inTable?: boolean;
  };

const HTML = new Set(["HTMLTag", "Comment", "ProcessingInstruction"]);

/** 隣り合う文字を1つの text にまとめる。 */
export const appendPhrase = (
  phrases: PhrasingContent[],
  next: PhrasingContent,
): void => {
  const last = phrases.at(-1);

  if (next.type === "text" && last?.type === "text") {
    last.value += next.value;

    if (last.position !== undefined && next.position !== undefined) {
      last.position.end = next.position.end;
    }
  } else if (next.type !== "text" || next.value !== "") {
    phrases.push(next);
  }
};

const codeValue = (node: SyntaxNode, context: InlineContext): string => {
  const [open, close] = node.getChildren("CodeMark");

  const value = literalText(node, {
    ...context,
    from: open?.to ?? node.from,
    to: close?.from ?? node.to,
  });

  const unpadded =
    /^[ \n][\s\S]*[ \n]$/v.test(value) && /[^ \n]/v.test(value)
      ? value.slice(1, -1)
      : value;

  return context.inTable === true ? unpadded.replaceAll("\\|", "|") : unpadded;
};

const autoLink = (node: SyntaxNode, context: InlineContext): Link | Text => {
  const enclosed = node.name === "Autolink";
  const from = enclosed ? node.from + 1 : node.from;
  const to = enclosed ? node.to - 1 : node.to;
  const value = context.text(from, to);

  const words: Text = {
    type: "text",
    value,
    position: context.position?.(from, to),
  };

  if (context.inLink === true) {
    return words;
  }

  const url =
    !enclosed && value.startsWith("www.")
      ? `http://${value}`
      : /^[a-z][a-z\d+.\-]*:/iv.test(value)
        ? value
        : `mailto:${value}`;

  return {
    type: "link",
    title: null,
    url: enclosed
      ? url
      : url.replace(/^https?:\/\//iv, (scheme) => scheme.toLowerCase()),
    children: [words],
    position: context.position?.(node.from, node.to),
  };
};

/** 子の記法を持たない、インラインのノードを読む。 */
export const readPhrase = (
  node: SyntaxNode,
  context: InlineContext,
): PhrasingContent => {
  const position = context.position?.(node.from, node.to);

  if (node.name === "URL" || node.name === "Autolink") {
    return autoLink(node, context);
  }

  if (node.name === "HardBreak") {
    return { type: "break", position };
  }

  if (node.name === "InlineCode") {
    return { type: "inlineCode", value: codeValue(node, context), position };
  }

  if (node.name === "FootnoteReference") {
    const label = footnoteTarget(node, context);

    if (label !== undefined) {
      return { type: "footnoteReference", ...label, position };
    }
  }

  const value = literalText(node, { ...context, from: node.from, to: node.to });

  return HTML.has(node.name)
    ? { type: "html", value, position }
    : {
        type: "text",
        value:
          node.name === "Escape" ||
          node.name === "Entity" ||
          node.name === "LinkLabel"
            ? decodeText(value)
            : value,
        position,
      };
};
