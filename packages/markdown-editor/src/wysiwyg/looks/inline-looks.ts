import type { SyntaxNode } from "@lezer/common";

import { linkTarget, footnoteTarget } from "@analemma/markdown-parser/syntax";

import type { Span } from "../../span";
import type { Look } from "./look";
import { hidden, type Planning } from "./planning";

/** 記号で囲むインライン記法の描き方。 */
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

const linkText = (
  node: SyntaxNode,
  { state, definitions }: Planning,
): Span | undefined => {
  const target = linkTarget(node, {
    text: (from, to) => state.sliceDoc(from, to),
    lineStart: (pos) => state.doc.lineAt(pos).from,
    definitions,
  });

  return target === undefined ||
    BLANK.test(state.sliceDoc(target.from, target.to))
    ? undefined
    : target;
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
    return holder?.name !== "LinkReference";
  }

  const close = holder.getChildren("LinkMark")[1];

  return (
    linkText(holder, planning) === undefined &&
    close !== undefined &&
    node.to <= close.from
  );
};

const footnoteLooks = (node: SyntaxNode, planning: Planning): Look[] =>
  footnoteTarget(node, {
    text: (from, to) => planning.state.sliceDoc(from, to),
    definitions: planning.definitions,
  }) === undefined
    ? []
    : [{ kind: "style", from: node.from, to: node.to, name: "mde-footnote" }];

/** インライン記法のノードから、見た目を作る。 */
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
