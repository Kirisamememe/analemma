import type { Element, ElementContent } from "hast";

const isWithinBody = ({ properties: { href } }: Element): boolean =>
  typeof href !== "string" || href.startsWith("#");

/** 本文の外へのリンクを、書きかけの画面を残すよう、別のタブで開くリンクにする。 */
export const openLinksInNewTab = <Node extends ElementContent>(
  node: Node,
): Node => {
  if (node.type !== "element") return node;

  const children = node.children.map((child) => openLinksInNewTab(child));

  const properties =
    node.tagName === "a" && !isWithinBody(node)
      ? { ...node.properties, rel: ["noreferrer"], target: "_blank" }
      : node.properties;

  return { ...node, children, properties };
};
