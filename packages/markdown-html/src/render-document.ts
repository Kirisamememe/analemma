import type { ElementContent, Root, RootContent } from "hast";

import { codeLanguageOf } from "./code-language";
import type { DirectiveRender } from "./directives/directive-definition";
import { placeholderIndexOf } from "./directives/directive-placeholders";
import { type DocumentInput, toDocumentHast } from "./document-hast";
import { collectAnchors, linkToAnchor } from "./local-links";
import { cleanHtml, schemaFor } from "./sanitize/clean-html";

/** 許可の一覧を通した、directive の `[ ]` の中。 */
type CleanedPlaceholder = {
  /** directive の場所に置く要素を作る関数。 */
  readonly render: DirectiveRender;
  /** 許可の一覧を通した、`[ ]` の中。 */
  readonly content: Root;
};

/** placeholder の要素を、directive を描いた要素に置き換えるのに使うもの。 */
type FillContext = {
  /** placeholder の要素の名前。 */
  readonly tag: string;
  /** placeholder の要素に置き換えた directive。 */
  readonly placeholders: readonly CleanedPlaceholder[];
  /** 本文の中の、リンクの行き先になれる id と name。 */
  readonly anchors: ReadonlySet<string>;
};

const fillNode = (
  node: RootContent,
  context: FillContext,
): ElementContent[] => {
  if (node.type === "text") {
    return [node];
  }

  if (node.type !== "element") {
    return [];
  }

  const index = placeholderIndexOf(node, context.tag);

  if (index === undefined) {
    return [
      {
        ...node,
        properties: {
          ...linkToAnchor(node, context.anchors),
          ...codeLanguageOf(node),
        },
        children: fillChildren(node.children, context),
      },
    ];
  }

  const placeholder = context.placeholders[index];

  return placeholder === undefined
    ? []
    : [
        ...placeholder.render(
          fillChildren(placeholder.content.children, context),
        ),
      ];
};

const fillChildren = (
  children: readonly RootContent[],
  context: FillContext,
): ElementContent[] => children.flatMap((child) => fillNode(child, context));

/** 解析した本文を、HTML の構文木にする。 */
export const renderDocument = (input: DocumentInput): Root => {
  const { children, placeholders, tag } = toDocumentHast(input);
  const schema = schemaFor(tag);
  const body = cleanHtml(children, schema);

  const cleaned = placeholders.map(({ children: inner, render }) => ({
    render,
    content: cleanHtml(inner, schema),
  }));

  return {
    type: "root",
    children: fillChildren(body.children, {
      tag,
      placeholders: cleaned,
      anchors: collectAnchors([body, ...cleaned.map(({ content }) => content)]),
    }),
  };
};
