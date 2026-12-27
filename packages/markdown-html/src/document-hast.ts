import type { Element, RootContent } from "hast";
import type { Code } from "mdast";
import { type State, defaultHandlers, toHast } from "mdast-util-to-hast";

import type { MarkdownDocument } from "@analemma/markdown-parser";

import type { DirectiveDefinition } from "./directives/directive-definition";
import {
  type PlaceholderRegistry,
  createPlaceholderHandler,
  placeholderTagFor,
} from "./directives/directive-placeholders";

/** 脚注に付ける文言。 */
export type FootnoteLabels = {
  /** 脚注の節の見出し。 */
  readonly heading?: string;
  /** 本文へ戻るリンクの、読み上げ用の名前を作る関数。 */
  readonly back?: (footnote: number, reference: number) => string;
};

/** HTML の構文木にする本文と、それに使うもの。 */
export type DocumentInput = {
  /** 解析した本文。 */
  readonly document: MarkdownDocument;
  /** 名前から引ける、directive の定義。 */
  readonly definitions: ReadonlyMap<string, DirectiveDefinition>;
  /** 脚注に付ける文言。 */
  readonly footnotes?: FootnoteLabels;
};

/** 許可の一覧を通す前の、HTML の構文木にした本文。 */
export type DocumentHast = PlaceholderRegistry & {
  /** directive を placeholder の要素に置き換えた本文。 */
  readonly children: readonly RootContent[];
};

/** コードブロックを、本文の先頭の改行が消えない `pre` にする。 */
const codeBlock = (state: State, node: Code): Element => {
  const pre = defaultHandlers.code(state, node);

  return { ...pre, children: [{ type: "text", value: "\n" }, ...pre.children] };
};

/** 解析した本文を、許可の一覧を通す前の、HTML の構文木にする。 */
export const toDocumentHast = ({
  definitions,
  document,
  footnotes = {},
}: DocumentInput): DocumentHast => {
  const { back, heading } = footnotes;

  const registry: PlaceholderRegistry = {
    tag: placeholderTagFor(document.source),
    placeholders: [],
    resolved: [],
  };

  const hast = toHast(document.tree, {
    allowDangerousHtml: true,
    clobberPrefix: "",
    footnoteBackLabel:
      back === undefined
        ? undefined
        : (footnote, reference) => back(footnote + 1, reference),
    footnoteLabel: heading,
    handlers: {
      code: codeBlock,
      leafDirective: createPlaceholderHandler(registry, definitions),
    },
  });

  return { ...registry, children: hast.type === "root" ? hast.children : [] };
};
