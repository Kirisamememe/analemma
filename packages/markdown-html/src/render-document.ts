import type { Element, ElementContent, Root, RootContent } from "hast";
import type { Code } from "mdast";
import { type State, defaultHandlers, toHast } from "mdast-util-to-hast";

import type {
  MarkdownDocument,
  MarkdownIssue,
} from "@analemma/markdown-parser";

import { codeLanguageOf } from "./code-language";
import type {
  DirectiveDefinition,
  DirectiveRender,
} from "./directives/directive-definition";
import {
  type PlaceholderRegistry,
  createPlaceholderHandler,
  placeholderIndexOf,
  placeholderTagFor,
} from "./directives/directive-placeholders";
import { createApartReader } from "./directives/read-apart";
import { collectAnchors, linkToAnchor } from "./local-links";
import { type Cleaned, cleanHtml, schemaFor } from "./sanitize/clean-html";
import { findDisallowedHtml } from "./sanitize/disallowed-html";

/** 脚注に付ける文言。 */
export type FootnoteLabels = {
  /** 脚注の節の見出し。 */
  readonly heading?: string;
  /** 本文へ戻るリンクの、読み上げ用の名前を作る関数。 */
  readonly back?: (footnote: number, reference: number) => string;
};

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

/** 許可の一覧を通した、directive の `[ ]` の中。 */
type CleanedPlaceholder = {
  /** directive の場所に置く要素を作る関数。 */
  readonly render: DirectiveRender;
  /** 許可の一覧を通す前と、通した後の、`[ ]` の中。 */
  readonly cleaned: Cleaned;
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

/** コードブロックを、本文の先頭の改行が消えない `pre` にする。 */
const codeBlock = (state: State, node: Code): Element => {
  const pre = defaultHandlers.code(state, node);

  return { ...pre, children: [{ type: "text", value: "\n" }, ...pre.children] };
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
          fillChildren(placeholder.cleaned.after.children, context),
        ),
      ];
};

const fillChildren = (
  children: readonly RootContent[],
  context: FillContext,
): ElementContent[] => children.flatMap((child) => fillNode(child, context));

/** 解析した本文を、HTML の構文木にする。 */
export const renderDocument = ({
  definitions,
  document,
  footnotes,
}: RenderInput): RenderedMarkdown => {
  const tag = placeholderTagFor(document.source);
  const { back } = footnotes;

  const registry: PlaceholderRegistry = {
    tag,
    placeholders: [],
    faults: [],
    unplaced: [],
    readApart: createApartReader(document.tree),
  };

  const hast = toHast(document.tree, {
    allowDangerousHtml: true,
    clobberPrefix: "",
    footnoteBackLabel:
      back === undefined
        ? undefined
        : (footnote, reference) => back(footnote + 1, reference),
    footnoteLabel: footnotes.heading,
    handlers: {
      code: codeBlock,
      leafDirective: createPlaceholderHandler(registry, definitions),
    },
  });

  const clean = { source: document.source, schema: schemaFor(tag) };

  const body = cleanHtml(hast.type === "root" ? hast.children : [], clean);

  const placeholders = registry.placeholders.map(({ children, render }) => ({
    render,
    cleaned: cleanHtml(children, clean),
  }));

  const placed = [body, ...placeholders.map(({ cleaned }) => cleaned)];

  const unplaced = registry.unplaced.map((children) =>
    cleanHtml(children, clean),
  );

  return {
    tree: {
      type: "root",
      children: fillChildren(body.after.children, {
        tag,
        placeholders,
        anchors: collectAnchors(placed.map(({ after }) => after)),
      }),
    },
    issues: distinct([
      ...document.issues,
      ...registry.faults,
      ...[...placed, ...unplaced].flatMap((fragment) =>
        findDisallowedHtml(fragment),
      ),
    ]).toSorted((first, second) => first.start - second.start),
  };
};
