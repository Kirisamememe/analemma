import type { SyntaxNode } from "@lezer/common";

import type { Look } from "./look";
import { hidden, type Planning } from "./planning";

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

const URL_HOLDERS = new Set(["Image", "Link", "LinkReference"]);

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

const linkLooks = (node: SyntaxNode, planning: Planning): Look[] => {
  const [open, close] = node.getChildren("LinkMark");

  if (
    open === undefined ||
    close === undefined ||
    node.getChild("URL") === null
  ) {
    return [];
  }

  return [
    { kind: "style", from: open.to, to: close.from, name: "mde-link" },
    ...(planning.touches(node)
      ? []
      : hidden([open, { from: close.from, to: node.to }])),
  ];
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

  if (node.name === "URL" && !URL_HOLDERS.has(node.parent?.name ?? "")) {
    return [{ kind: "style", from: node.from, to: node.to, name: "mde-link" }];
  }

  if (node.name === "FootnoteReference") {
    return [
      { kind: "style", from: node.from, to: node.to, name: "mde-footnote" },
    ];
  }

  return wrappedLooks(node, planning);
};
