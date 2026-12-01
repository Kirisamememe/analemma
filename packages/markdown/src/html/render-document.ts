import type { ElementContent, Root, RootContent } from "hast";
import type { Root as SyntaxTree } from "mdast";

import type { DirectiveDefinition } from "../directives/directive-definition";
import type { MarkdownDocument } from "../markdown-document";
import type { MarkdownIssue } from "../markdown-issue";
import {
  type CleanedPlaceholder,
  type FootnoteLabels,
  convertTree,
} from "./convert-tree";
import {
  placeholderIndexOf,
  placeholderTagFor,
} from "./directive-placeholders";
import { collectAnchors, linkToAnchor } from "./local-links";
import { createApartReader, definitionsIn } from "./read-apart";

/** HTML の構文木にした本文。 */
export type RenderedMarkdown = {
  /** HTML の構文木(hast)。 */
  readonly tree: Root;
  /** 解析と変換で見つけた誤り。 */
  readonly issues: readonly MarkdownIssue[];
};

/** `renderDocument` が受け取るもの。 */
export type RenderInput = {
  /** 解析した本文。 */
  readonly document: MarkdownDocument;
  /** 名前から引ける、directive の定義。 */
  readonly definitions: ReadonlyMap<string, DirectiveDefinition>;
  /** 脚注に付ける文言。 */
  readonly footnotes: FootnoteLabels;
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

const distinct = (issues: readonly MarkdownIssue[]): MarkdownIssue[] => [
  ...new Map(
    issues.map((issue) => [
      `${issue.code}:${String(issue.start)}:${String(issue.end)}:${JSON.stringify(issue.values)}`,
      issue,
    ]),
  ).values(),
];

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
        properties: linkToAnchor(node, context.anchors),
        children: fillChildren(node.children, context),
      },
    ];
  }

  const placeholder = context.placeholders[index];

  return placeholder === undefined
    ? []
    : [
        ...placeholder.render(
          fillChildren(placeholder.cleaned.after.children, context),
        ),
      ];
};

const fillChildren = (
  children: readonly RootContent[],
  context: FillContext,
): ElementContent[] => children.flatMap((child) => fillNode(child, context));

const footnoteBodiesOf = (tree: SyntaxTree): SyntaxTree | undefined => {
  const definitions = definitionsIn(tree);

  const bodies = definitions.flatMap((definition) =>
    definition.type === "footnoteDefinition" ? definition.children : [],
  );

  return bodies.length === 0
    ? undefined
    : { type: "root", children: [...bodies, ...definitions] };
};

/** 解析した本文を、HTML の構文木にする。 */
export const renderDocument = ({
  definitions,
  document,
  footnotes,
}: RenderInput): RenderedMarkdown => {
  const tag = placeholderTagFor(document.source);

  const conversion = {
    source: document.source,
    tag,
    definitions,
    footnotes,
    readApart: createApartReader(document.tree),
  };

  const { body, issues, placeholders } = convertTree(document.tree, conversion);
  const footnoteBodies = footnoteBodiesOf(document.tree);

  return {
    tree: {
      type: "root",
      children: fillChildren(body.after.children, {
        tag,
        placeholders,
        anchors: collectAnchors([
          body.after,
          ...placeholders.map(({ cleaned }) => cleaned.after),
        ]),
      }),
    },
    issues: distinct([
      ...document.issues,
      ...issues,
      ...(footnoteBodies === undefined
        ? []
        : convertTree(footnoteBodies, conversion).issues),
    ]).toSorted((first, second) => first.start - second.start),
  };
};
