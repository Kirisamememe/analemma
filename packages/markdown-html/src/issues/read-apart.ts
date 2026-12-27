import type { RootContent } from "hast";
import type { Definition, FootnoteDefinition, Nodes, Root } from "mdast";
import type { LeafDirective } from "mdast-util-directive";
import { toHast } from "mdast-util-to-hast";

const definitionsIn = (node: Nodes): (Definition | FootnoteDefinition)[] => {
  if (node.type === "definition") {
    return [node];
  }

  const inner =
    "children" in node
      ? node.children.flatMap((child) => definitionsIn(child))
      : [];

  return node.type === "footnoteDefinition" ? [node, ...inner] : inner;
};

/** directive の `[ ]` の中を、本文とは別に、HTML の構文木にする関数を作る。 */
export const createApartReader = (
  tree: Root,
): ((node: LeafDirective) => RootContent[]) => {
  const definitions = definitionsIn(tree);

  return ({ children }) => {
    const read = toHast(
      {
        type: "root",
        children: [{ type: "paragraph", children }, ...definitions],
      },
      { allowDangerousHtml: true },
    );

    return read.type === "root" ? read.children : [];
  };
};
