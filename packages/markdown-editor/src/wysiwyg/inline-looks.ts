import type { SyntaxNode } from "@lezer/common";

import type { Look } from "./look";
import { hidden, type Planning, type Span } from "./planning";

/** 記号で囲む、行の中の記法の描き方。 */
type Wrapped = {
  /** 囲まれた範囲に付ける class。 */
  readonly name: string;
  /** 記号のノードの名前。 */
  readonly mark: string;
};

const WRAPPED: Readonly<Record<string, Wrapped>> = {
  StrongEmphasis: { name: "mde-strong", mark: "EmphasisMark" },
  Emphasis: { name: "mde-emphasis", mark: "EmphasisMark" },
  Strikethrough: { name: "mde-strike", mark: "StrikethroughMark" },
  InlineCode: { name: "mde-code", mark: "CodeMark" },
};

const INLINE_LINK_MARKS = 4;
const BLANK = /^\s*$/v;

const wrappedLooks = (
  node: SyntaxNode,
  planning: Planning,
): Look[] | undefined => {
  const wrapped = WRAPPED[node.name];

  return wrapped === undefined
    ? undefined
    : [
        { kind: "style", from: node.from, to: node.to, name: wrapped.name },
        ...(planning.touches(node)
          ? []
          : hidden(node.getChildren(wrapped.mark))),
      ];
};

const linkText = (node: SyntaxNode, planning: Planning): Span | undefined => {
  const marks = node.getChildren("LinkMark");
  const [open, close] = marks;

  return open === undefined ||
    close === undefined ||
    marks.length !== INLINE_LINK_MARKS ||
    BLANK.test(planning.state.sliceDoc(open.to, close.from))
    ? undefined
    : { from: open.to, to: close.from };
};

const linkLooks = (node: SyntaxNode, planning: Planning): Look[] => {
  const text = linkText(node, planning);

  return text === undefined
    ? []
    : [
        { kind: "style", from: text.from, to: text.to, name: "mde-link" },
        ...(planning.touches(node)
          ? []
          : hidden([
              { from: node.from, to: text.from },
              { from: text.to, to: node.to },
            ])),
      ];
};

const isWrittenUrl = (node: SyntaxNode, planning: Planning): boolean => {
  const holder = node.parent;

  if (holder?.name !== "Link") {
    return holder?.name !== "Image" && holder?.name !== "LinkReference";
  }

  const close = holder.getChildren("LinkMark")[1];

  return (
    linkText(holder, planning) === undefined &&
    close !== undefined &&
    node.to <= close.from
  );
};

/** 行の中の記法のノードから、見た目を作る。 */
export const inlineLooks = (
  node: SyntaxNode,
  planning: Planning,
): Look[] | undefined => {
  if (node.name === "Link") {
    return linkLooks(node, planning);
  }

  if (node.name === "Autolink") {
    return planning.touches(node) ? [] : hidden(node.getChildren("LinkMark"));
  }

  if (node.name === "URL") {
    return isWrittenUrl(node, planning)
      ? [{ kind: "style", from: node.from, to: node.to, name: "mde-link" }]
      : [];
  }

  if (node.name === "FootnoteReference") {
    return [
      { kind: "style", from: node.from, to: node.to, name: "mde-footnote" },
    ];
  }

  return wrappedLooks(node, planning);
};
