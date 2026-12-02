import type { SyntaxNode, Tree } from "@lezer/common";
import type { ReferenceType } from "mdast";
import { decodeString } from "micromark-util-decode-string";

import { QUOTE_BLOCK } from "../../syntax/blocks/block-quote";

/** 指定した範囲に書かれた本文を返す関数。 */
export type ReadText = (from: number, to: number) => string;

/** 本文にある定義の名前。 */
export type Definitions = {
  /** 参照リンクと画像の定義。 */
  readonly links: ReadonlySet<string>;
  /** 脚注の定義。 */
  readonly footnotes: ReadonlySet<string>;
};

/** 記法が参照できる本文と定義。 */
export type ReferenceContext = {
  /** 範囲に対応する本文。 */
  readonly text: ReadText;
  /** 本文にある定義。 */
  readonly definitions: Definitions;
};

/** 定義と参照を対応付ける名前。 */
type Label = {
  /** 大文字と小文字や空白の違いを除いた名前。 */
  readonly identifier: string;
  /** 文字参照と escape を解いた名前。 */
  readonly label: string;
};

/** 行き先があるリンクの文字、または画像の alt の範囲。 */
type Target = {
  /** 角括弧の中の始まり。 */
  readonly from: number;
  /** 角括弧の中の終わり。 */
  readonly to: number;
  /** 参照形式の名前と書き方。 */
  readonly reference?: Label & {
    /** 参照リンクの書き方。 */
    readonly type: ReferenceType;
  };
};

type LabelRange = Pick<ReferenceContext, "text"> &
  Partial<Pick<Target, "from" | "to">>;

const CONTAINERS = new Set([
  "Document",
  QUOTE_BLOCK,
  "BulletList",
  "OrderedList",
  "ListItem",
  "FootnoteDefinition",
]);

/** 定義の名前を大文字にそろえ、Markdown の空白をまとめる。 */
export const normalizeLabel = (label: string): string =>
  label
    .replaceAll(/[\t\n\r ]+/gv, " ")
    .replaceAll(/^ | $/gv, "")
    .toLowerCase()
    .toUpperCase();

/** 書かれた名前を定義と参照に共通の形にする。 */
export const labelOf = (raw: string): Label => ({
  identifier: normalizeLabel(raw).toLowerCase(),
  label: decodeString(raw),
});

/** 参照リンクの名前から、引用の記号を除いた文字を取る。 */
export const linkLabel = (
  node: SyntaxNode,
  { from = node.from + 1, text, to = node.to - 1 }: LabelRange,
): string => {
  const raw = text(from, to);

  if (!raw.includes("\n")) {
    return raw;
  }

  const pieces: string[] = [];
  let start = from;

  node.cursor().iterate((child) => {
    if (child.name === "QuoteMark" && child.from >= from && child.to <= to) {
      pieces.push(text(start, child.from));
      start = child.to;
    }
  });

  return pieces.join("") + text(start, to);
};

/** 脚注の定義か参照の記号から、名前を読む。 */
export const footnoteLabel = (node: SyntaxNode, text: ReadText): Label =>
  labelOf(
    text(
      node.from + "[^".length,
      node.to - (node.name === "FootnoteLabel" ? "]:".length : 1),
    ),
  );

/** 文書のブロックから、参照リンクと脚注が引ける定義を集める。 */
export const collectReferences = (tree: Tree, text: ReadText): Definitions => {
  const links = new Set<string>();
  const footnotes = new Set<string>();

  tree.iterate({
    enter: (node) => {
      if (node.name === "LinkReference") {
        const label = node.node.getChild("LinkLabel");

        if (label !== null) {
          links.add(normalizeLabel(linkLabel(label, { text })));
        }
      }

      if (node.name === "FootnoteLabel") {
        footnotes.add(
          normalizeLabel(text(node.from + "[^".length, node.to - "]:".length)),
        );
      }

      return CONTAINERS.has(node.name);
    },
  });

  return { links, footnotes };
};

/** 脚注が指す定義の名前を読む。 */
export const footnoteTarget = (
  node: SyntaxNode,
  { definitions, text }: ReferenceContext,
): Label | undefined => {
  const raw = text(node.from + "[^".length, node.to - 1);

  return definitions.footnotes.has(normalizeLabel(raw))
    ? labelOf(raw)
    : undefined;
};

/** 直接書いた行き先か定義があるときに、リンクの文字の範囲を返す。 */
export const linkTarget = (
  node: SyntaxNode,
  { definitions, text }: ReferenceContext,
): Target | undefined => {
  const [open, close, destination] = node.getChildren("LinkMark");

  if (open === undefined || close === undefined) {
    return undefined;
  }

  const span = { from: open.to, to: close.from };

  if (destination !== undefined) {
    return span;
  }

  const label = node.getChild("LinkLabel");
  const explicit = label !== null && label.to - label.from > "[]".length;

  const raw = explicit
    ? linkLabel(label, { text })
    : linkLabel(node, { ...span, text });

  return definitions.links.has(normalizeLabel(raw))
    ? {
        ...span,
        reference: {
          ...labelOf(raw),
          type: explicit ? "full" : label === null ? "shortcut" : "collapsed",
        },
      }
    : undefined;
};
