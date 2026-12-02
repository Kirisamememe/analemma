import type { SyntaxNode } from "@lezer/common";

import { labelOf, normalizeLabel } from "./definitions";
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
const EMPTY_LABEL = "[]".length;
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

const isDrawnLink = (node: SyntaxNode, planning: Planning): boolean => {
  const marks = node.getChildren("LinkMark");
  const [open, close] = marks;

  if (open === undefined || close === undefined) {
    return false;
  }

  const label = node.getChild("LinkLabel");

  return (
    marks.length === INLINE_LINK_MARKS ||
    planning.definitions.links.has(
      labelOf(
        planning.state,
        label === null || label.to - label.from === EMPTY_LABEL
          ? { node, from: open.to, to: close.from }
          : { node: label, from: label.from + 1, to: label.to - 1 },
      ),
    )
  );
};

const linkText = (node: SyntaxNode, planning: Planning): Span | undefined => {
  const [open, close] = node.getChildren("LinkMark");

  return open === undefined ||
    close === undefined ||
    BLANK.test(planning.state.sliceDoc(open.to, close.from)) ||
    !isDrawnLink(node, planning)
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

const footnoteLooks = (node: SyntaxNode, planning: Planning): Look[] =>
  planning.definitions.footnotes.has(
    normalizeLabel(
      planning.state.sliceDoc(node.from + "[^".length, node.to - "]".length),
    ),
  )
    ? [{ kind: "style", from: node.from, to: node.to, name: "mde-footnote" }]
    : [];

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
    return footnoteLooks(node, planning);
  }

  return wrappedLooks(node, planning);
};
