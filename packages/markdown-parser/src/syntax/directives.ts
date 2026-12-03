import type { SyntaxNode } from "@lezer/common";
import type {
  BlockContext,
  Element,
  Line,
  MarkdownConfig,
} from "@lezer/markdown";

import { ATTRIBUTE, attributesOf } from "./directive-attributes";

/** directive の行の中の、部分ごとの終わりの位置。 */
type DirectiveParts = {
  /** 行の初めの `:` の並びの終わり。 */
  readonly colons: number;
  /** 名前の終わり。 */
  readonly name: number;
  /** `[ ]` の終わり。 */
  readonly label: number;
  /** `{ }` の終わり。 */
  readonly attributes: number;
};

/** 行の中で見つけた directive。 */
type FoundDirective = DirectiveParts & {
  /** 本文の文字列の中の、directive の始まり。 */
  readonly from: number;
  /** directive の文字列。 */
  readonly text: string;
};

/** `[ ]` の対応を数えている途中の状態。 */
type LabelScan = {
  /** 開いている `[` の数。 */
  readonly depth: number;
  /** 最初の `[` を閉じる `]` の、次の位置。 */
  readonly end: number;
};

const COLONS = /^:+/v;

const NAME =
  /^[^\s[[\p{P}\p{S}]--[\u{10000}-\u{10FFFF}]]](?:[\-_]*[^\s[[\p{P}\p{S}]--[\u{10000}-\u{10FFFF}]]])*/v;

const LABEL_TOKEN = /\\[\[\\\]]|[\[\]]/gv;

const BLANK = /^[\t ]*$/v;
const COLON = 58;
const CODE_INDENT = 4;
const LEAF_COLONS = 2;
const MAX_LABEL_DEPTH = 33;

const labelLength = (text: string): number =>
  [...text.matchAll(LABEL_TOKEN)].reduce<LabelScan>(
    (scan, token) => {
      if (scan.end > 0 || scan.depth < 0 || token[0].startsWith("\\")) {
        return scan;
      }

      if (token[0] === "[") {
        return scan.depth === MAX_LABEL_DEPTH
          ? { depth: -1, end: 0 }
          : { depth: scan.depth + 1, end: 0 };
      }

      return scan.depth === 1
        ? { depth: 0, end: token.index + 1 }
        : { depth: scan.depth - 1, end: 0 };
    },
    { depth: 0, end: 0 },
  ).end;

const attributesLength = (text: string): number => {
  const read = [...text.slice(1).matchAll(ATTRIBUTE)].reduce(
    (length, [token]) => length + token.length,
    1,
  );

  return text[read] === "}" ? read + 1 : 0;
};

const partsOf = (text: string): DirectiveParts => {
  const colons = COLONS.exec(text)?.[0].length ?? 0;
  const name = colons + (NAME.exec(text.slice(colons))?.[0].length ?? 0);

  const label =
    text[name] === "[" ? name + labelLength(text.slice(name)) : name;

  const attributes =
    text[label] === "{" ? label + attributesLength(text.slice(label)) : label;

  return { colons, name, label, attributes };
};

const isDirective = (
  { attributes, colons, name }: DirectiveParts,
  text: string,
): boolean => {
  const named = name > colons;
  const bare = attributes === colons;

  return (
    BLANK.test(text.slice(attributes)) &&
    (colons === LEAF_COLONS ? named : colons > LEAF_COLONS && (named || bare))
  );
};

const directiveAt = (
  cx: BlockContext,
  line: Line,
): FoundDirective | undefined => {
  if (line.next !== COLON || line.indent >= line.baseIndent + CODE_INDENT) {
    return undefined;
  }

  const text = line.text.slice(line.pos);
  const parts = partsOf(text);

  return isDirective(parts, text)
    ? { ...parts, from: cx.lineStart + line.pos, text }
    : undefined;
};

const elementsOf = (
  cx: BlockContext,
  { attributes, colons, from, label, name, text }: FoundDirective,
): Element[] => [
  cx.elt("DirectiveMark", from, from + colons),
  ...(name > colons
    ? [cx.elt("DirectiveName", from + colons, from + name)]
    : []),
  ...(label > name
    ? [
        cx.elt(
          "DirectiveLabel",
          from + name,
          from + label,
          cx.parser.parseInline(
            text.slice(name + 1, label - 1),
            from + name + 1,
          ),
        ),
      ]
    : []),
  ...(attributes > label
    ? [cx.elt("DirectiveAttributes", from + label, from + attributes)]
    : []),
];

/** leaf の directive と、container の directive を開く行・閉じる行を読む拡張。 */
export const directives: MarkdownConfig = {
  defineNodes: [
    { name: "LeafDirective", block: true },
    { name: "DirectiveFence", block: true },
    { name: "DirectiveMark" },
    { name: "DirectiveName" },
    { name: "DirectiveLabel" },
    { name: "DirectiveAttributes" },
  ],
  parseBlock: [
    {
      name: "Directive",
      before: "LinkReference",
      endLeaf: (cx, line) => directiveAt(cx, line) !== undefined,
      parse: (cx, line) => {
        const found = directiveAt(cx, line);

        if (found === undefined) {
          return false;
        }

        cx.addElement(
          cx.elt(
            found.colons === LEAF_COLONS ? "LeafDirective" : "DirectiveFence",
            found.from,
            found.from + found.attributes,
            elementsOf(cx, found),
          ),
        );
        cx.nextLine();

        return true;
      },
    },
  ],
};

/** 本文に書かれた directive。 */
export type DirectiveUse = {
  /** directive の名前。 */
  readonly name: string;
  /** 属性の名前と値。 */
  readonly attributes: Readonly<Record<string, string>>;
};

/** directive のノードから名前と属性を読む。 */
export const directiveHeader = (
  node: SyntaxNode,
  text: (from: number, to: number) => string,
): DirectiveUse => {
  const name = node.getChild("DirectiveName");
  const attributes = node.getChild("DirectiveAttributes");

  return {
    name: name === null ? "" : text(name.from, name.to),
    attributes:
      attributes === null
        ? {}
        : attributesOf(text(attributes.from, attributes.to)),
  };
};
