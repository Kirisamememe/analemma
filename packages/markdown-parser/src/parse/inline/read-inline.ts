import type { SyntaxNode } from "@lezer/common";
import type { Image, PhrasingContent } from "mdast";
import { toString } from "mdast-util-to-string";

import {
  linkTarget,
  type ReferenceContext,
} from "../../syntax/inline/references";
import { linkResource } from "./link-values";
import { appendPhrase, type InlineContext, readPhrase } from "./phrases";

const WRAPPED: Readonly<Record<string, "strong" | "emphasis" | "delete">> = {
  StrongEmphasis: "strong",
  Emphasis: "emphasis",
  Strikethrough: "delete",
};

const linked = (
  node: SyntaxNode,
  context: InlineContext,
): PhrasingContent[] => {
  const target = linkTarget(node, context);

  if (target === undefined) {
    return readInline(node, { ...context, from: node.from, to: node.to });
  }

  const children = readInline(node, {
    ...context,
    from: target.from,
    to: target.to,
    inLink: node.name === "Link",
  });

  const position = context.position?.(node.from, node.to);

  if (target.reference === undefined) {
    const resource = linkResource(node, context);

    return node.name === "Image"
      ? [{ type: "image", ...resource, alt: toString(children), position }]
      : [{ type: "link", ...resource, children, position }];
  }

  const { identifier, label, type: referenceType } = target.reference;
  const reference = { identifier, label, referenceType, position };

  return node.name === "Image"
    ? [{ type: "imageReference", ...reference, alt: toString(children) }]
    : [{ type: "linkReference", ...reference, children }];
};

/** 画像を直接書いた記法から、URL と alt を読む。 */
export const directImage = (
  node: SyntaxNode,
  context: ReferenceContext,
): Image | undefined => {
  if (node.name !== "Image") {
    return undefined;
  }

  const [image] = linked(node, context);

  return image?.type === "image" ? image : undefined;
};

const readChild = (
  node: SyntaxNode,
  context: InlineContext,
): PhrasingContent[] => {
  if (node.name === "Link" || node.name === "Image") {
    return linked(node, context);
  }

  const wrapped = WRAPPED[node.name];

  if (wrapped !== undefined) {
    const from = node.firstChild?.to ?? node.from;
    const to = node.lastChild?.from ?? node.to;

    return [
      {
        type: wrapped,
        children: readInline(node, { ...context, from, to }),
        position: context.position?.(node.from, node.to),
      },
    ];
  }

  return [readPhrase(node, context)];
};

/** 指定されたブロックかインライン要素の中から、インライン記法と文字を読む。 */
export const readInline = (
  parent: SyntaxNode,
  context: InlineContext,
): PhrasingContent[] => {
  const from = context.from ?? parent.from;
  const to = context.to ?? parent.to;
  const phrases: PhrasingContent[] = [];
  let start = from;
  let afterQuote = false;

  const appendText = (end: number): void => {
    const value = context.text(start, end);

    const leading =
      afterQuote || (start > 0 && context.text(start - 1, start) === "\n")
        ? (/^[\t ]*/v.exec(value)?.[0].length ?? 0)
        : 0;

    const trailing =
      end === parent.to &&
      (parent.name === "Paragraph" || parent.name === "Task")
        ? (/[\t ]*$/v.exec(value)?.[0].length ?? 0)
        : 0;

    const words = value
      .slice(leading, value.length - trailing)
      .replaceAll(/[\t ]*\n[\t ]*/gv, "\n");

    if (words !== "") {
      appendPhrase(phrases, {
        type: "text",
        value: words,
        position: context.position?.(start + leading, end - trailing),
      });
    }
  };

  for (
    let child = parent.firstChild;
    child !== null;
    child = child.nextSibling
  ) {
    if (child.from < from || child.to > to) {
      continue;
    }

    appendText(child.from);
    afterQuote = child.name === "QuoteMark";

    if (!afterQuote) {
      for (const phrase of readChild(child, {
        ...context,
        inTable: context.inTable === true || parent.name === "TableCell",
      })) {
        appendPhrase(phrases, phrase);
      }
    }

    start = child.to;
  }

  appendText(to);

  return phrases;
};
