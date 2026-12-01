import type { LeafDirective } from "mdast-util-directive";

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
