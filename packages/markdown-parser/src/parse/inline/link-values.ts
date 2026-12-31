import type { SyntaxNode } from "@lezer/common";
import type { Definition, Resource } from "mdast";

import { literalText } from "../../syntax/blocks/literal-text";
import { decodeText } from "../../syntax/inline/decode-text";
import { labelOf, linkLabel } from "../../syntax/inline/references";
import type { ParseContext } from "../context";

/** リンクや画像の URL と title を、区切りの記号を除いて読む。 */
export const linkResource = (
  node: SyntaxNode,
  context: Pick<ParseContext, "text" | "lineStart">,
): Resource => {
  const start =
    node.name === "LinkReference"
      ? node.from
      : (node.getChildren("LinkMark")[2]?.to ?? node.to);

  const url = node.getChildren("URL").find((child) => child.from >= start);
  const destination = url === undefined ? "" : context.text(url.from, url.to);
  const title = node.getChild("LinkTitle");

  return {
    url: decodeText(
      destination.startsWith("<") ? destination.slice(1, -1) : destination,
    ),
    title:
      title === null
        ? null
        : decodeText(
            literalText(title, {
              ...context,
              from: title.from + 1,
              to: title.to - 1,
            }),
          ),
  };
};

/** 参照リンクと画像の定義を読む。 */
export const readDefinition = (
  node: SyntaxNode,
  context: ParseContext,
): Definition => {
  const label = node.getChild("LinkLabel");

  return {
    type: "definition",
    ...labelOf(label === null ? "" : linkLabel(label, context)),
    ...linkResource(node, context),
    position: context.position(node.from, node.to),
  };
};
