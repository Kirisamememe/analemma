import type { SyntaxNode } from "@lezer/common";

import {
  afterColumn,
  containerIndent,
} from "../../syntax/blocks/container-indent";
import type { ParseContext } from "../context";

/** 構文木の範囲と、本文から文字列を引く手段。 */
type Literal = Pick<ParseContext, "lineStart" | "text"> & {
  /** 読み始める位置。 */
  readonly from?: number;
  /** 読み終える位置。 */
  readonly to?: number;
};

/** ノードの内側の文字列を、続きの行から引用の記号や項目の字下げを除いて読む。 */
export const literalText = (node: SyntaxNode, range: Literal): string => {
  const from = range.from ?? node.from;
  const text = range.text(from, range.to ?? node.to);

  if (!text.includes("\n")) {
    return text;
  }

  const [first = "", ...rest] = text.split("\n");
  const indent = containerIndent(node, range);
  let start = from + first.length + 1;

  return [
    first,
    ...rest.map((line) => {
      const value = afterColumn(line, indent({ from: start, text: line })).text;
      start += line.length + 1;

      return value;
    }),
  ].join("\n");
};
