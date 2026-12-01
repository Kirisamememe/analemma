import type { RootContent } from "hast";
import type { Root } from "mdast";
import type { LeafDirective } from "mdast-util-directive";
import { toHast } from "mdast-util-to-hast";

import type {
  DirectiveDefinition,
  DirectiveRender,
} from "../directives/directive-definition";
import type { MarkdownIssue } from "../markdown-issue";
import { type Cleaned, cleanHtml, schemaFor } from "./clean-html";
import {
  type PlaceholderRegistry,
  createPlaceholderHandler,
} from "./directive-placeholders";
import { findDisallowedHtml } from "./disallowed-html";

/** 脚注に付ける文言。 */
export type FootnoteLabels = {
  /** 脚注の節の見出し。 */
  readonly heading?: string;
  /** 本文へ戻るリンクの、読み上げ用の名前を作る関数。 */
  readonly back?: (footnote: number, reference: number) => string;
};

/** 構文木を HTML の構文木にするのに使うもの。 */
export type Conversion = {
  /** 本文の文字列。 */
  readonly source: string;
  /** placeholder の要素の名前。 */
  readonly tag: string;
  /** 名前から引ける、directive の定義。 */
  readonly definitions: ReadonlyMap<string, DirectiveDefinition>;
  /** 脚注に付ける文言。 */
  readonly footnotes: FootnoteLabels;
  /** directive の `[ ]` の中を、本文とは別に、HTML の構文木にする関数。 */
  readonly readApart: (node: LeafDirective) => readonly RootContent[];
};

/** 許可の一覧を通した、directive の `[ ]` の中。 */
export type CleanedPlaceholder = {
  /** directive の場所に置く要素を作る関数。 */
  readonly render: DirectiveRender;
  /** 許可の一覧を通す前と、通した後の、`[ ]` の中。 */
  readonly cleaned: Cleaned;
};

/** 構文木を HTML の構文木にし、許可の一覧を通した結果。 */
export type Converted = {
  /** 許可の一覧を通す前と、通した後の、本文。 */
  readonly body: Cleaned;
  /** placeholder の要素に置き換えた directive。 */
  readonly placeholders: readonly CleanedPlaceholder[];
  /** 描けない directive の誤りと、許可していない HTML の誤り。 */
  readonly issues: readonly MarkdownIssue[];
};

/** 構文木を HTML の構文木にし、本文に書いたものに、許可の一覧を通す。 */
export const convertTree = (
  tree: Root,
  { definitions, footnotes, readApart, source, tag }: Conversion,
): Converted => {
  const { back } = footnotes;

  const registry: PlaceholderRegistry = {
    tag,
    placeholders: [],
    faults: [],
    unplaced: [],
    readApart,
  };

  const hast = toHast(tree, {
    allowDangerousHtml: true,
    clobberPrefix: "",
    footnoteBackLabel:
      back === undefined
        ? undefined
        : (footnote, reference) => back(footnote + 1, reference),
    footnoteLabel: footnotes.heading,
    handlers: {
      leafDirective: createPlaceholderHandler(registry, definitions),
    },
  });

  const clean = { source, schema: schemaFor(tag) };
  const body = cleanHtml(hast.type === "root" ? hast.children : [], clean);

  const placeholders = registry.placeholders.map(({ children, render }) => ({
    render,
    cleaned: cleanHtml(children, clean),
  }));

  const unplaced = registry.unplaced.map((children) =>
    cleanHtml(children, clean),
  );

  return {
    body,
    placeholders,
    issues: [
      ...registry.faults,
      ...[
        body,
        ...placeholders.map(({ cleaned }) => cleaned),
        ...unplaced,
      ].flatMap((fragment) => findDisallowedHtml(fragment)),
    ],
  };
};
