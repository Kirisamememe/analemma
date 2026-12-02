import type { Nodes } from "mdast";
import type { LeafDirective } from "mdast-util-directive";

import type { MarkdownDocument } from "../markdown-document";
import type { DirectiveUse } from "./directive-definition";

/** 構文木の directive から、定義に渡す値を作る。 */
export const toDirectiveUse = ({
  attributes,
  name,
}: LeafDirective): DirectiveUse => ({
  name,
  attributes: Object.fromEntries(
    Object.entries(attributes ?? {}).map(([key, value]) => [key, value ?? ""]),
  ),
});

const usesIn = (node: Nodes): DirectiveUse[] => {
  if (node.type === "leafDirective") {
    return [toDirectiveUse(node)];
  }

  return "children" in node
    ? node.children.flatMap((child) => usesIn(child))
    : [];
};

/** 解析した本文から、本文に書かれた leaf の directive(`::名前`)を、出てくる順に集める。 */
export const directiveUses = ({ tree }: MarkdownDocument): DirectiveUse[] =>
  usesIn(tree);
