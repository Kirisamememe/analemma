import { syntaxTree } from "@codemirror/language";
import { type EditorState, StateField } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

import { QUOTE_BLOCK } from "@analemma/markdown-parser/syntax";

import { wholeSyntaxTree } from "../../editor/markdown-language";
/** 本文に書いてある、定義の名前。 */
export type Definitions = {
  /** 参照リンクの定義の名前。 */
  readonly links: ReadonlySet<string>;
  /** 脚注の定義の名前。 */
  readonly footnotes: ReadonlySet<string>;
};

const CONTAINERS = new Set([
  "Document",
  QUOTE_BLOCK,
  "BulletList",
  "OrderedList",
  "ListItem",
  "FootnoteDefinition",
]);

/** 定義や参照の名前を書いてある場所。 */
export type LabelSource = {
  /** 名前を含むノード。 */
  readonly node: SyntaxNode;
  /** 名前の始まり。 */
  readonly from: number;
  /** 名前の終わり。 */
  readonly to: number;
};

const WHITESPACE = /[\t\n\r ]+/gv;
const EDGE_SPACE = /^ | $/gv;
const FOOTNOTE_PREFIX = "[^".length;
const FOOTNOTE_SUFFIX = "]:".length;

/** 定義や参照の名前を、大文字と小文字や空白の違いを除いた、比べるための形にする。 */
export const normalizeLabel = (label: string): string =>
  label
    .replaceAll(WHITESPACE, " ")
    .replaceAll(EDGE_SPACE, "")
    .toLowerCase()
    .toUpperCase();

/** 本文に書いてある、定義や参照の名前を、引用の記号を除いて、比べるための形で読む。 */
export const labelOf = (
  state: EditorState,
  { from, node, to }: LabelSource,
): string => {
  const marks: number[] = [];

  node.cursor().iterate((child) => {
    if (child.name === "QuoteMark" && child.from >= from && child.to <= to) {
      marks.push(child.from);
    }
  });

  return normalizeLabel(
    [from, ...marks.map((mark) => mark + 1)]
      .map((start, index) => state.sliceDoc(start, marks[index] ?? to))
      .join(""),
  );
};

/** 本文の全体から、定義の名前を集める。 */
export const collectDefinitions = (state: EditorState): Definitions => {
  const links = new Set<string>();
  const footnotes = new Set<string>();

  wholeSyntaxTree(state).iterate({
    enter: (node) => {
      const label =
        node.name === "LinkReference" ? node.node.getChild("LinkLabel") : null;

      if (label !== null) {
        links.add(
          labelOf(state, {
            node: label,
            from: label.from + 1,
            to: label.to - 1,
          }),
        );
      }

      if (node.name === "FootnoteLabel") {
        footnotes.add(
          normalizeLabel(
            state.sliceDoc(
              node.from + FOOTNOTE_PREFIX,
              node.to - FOOTNOTE_SUFFIX,
            ),
          ),
        );
      }

      return CONTAINERS.has(node.name);
    },
  });

  return { links, footnotes };
};

/** 本文に書いてある定義の名前を持つ、エディタの状態の field。 */
export const definitions = StateField.define<Definitions>({
  create: collectDefinitions,
  update: (value, transaction) =>
    syntaxTree(transaction.state) === syntaxTree(transaction.startState)
      ? value
      : collectDefinitions(transaction.state),
});
