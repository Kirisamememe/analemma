import type { RenderedMarkdown } from "@analemma/markdown-html";

/** HTML の構文木にした本文。 */
type BodyTree = RenderedMarkdown["tree"];

/** 構文木の中の要素か文字。 */
type BodyNode = BodyTree["children"][number];

/** 構文木の中の要素。 */
type BodyElement = Extract<BodyNode, Record<"type", "element">>;

const isLinkOut = ({ tagName, properties: { href } }: BodyElement): boolean =>
  tagName === "a" && typeof href === "string" && !href.startsWith("#");

const openLinksInNewTab = <Node extends BodyNode>(node: Node): Node => {
  if (node.type !== "element") return node;

  const children = node.children.map((child) => openLinksInNewTab(child));

  const properties = isLinkOut(node)
    ? { ...node.properties, rel: ["noreferrer"], target: "_blank" }
    : node.properties;

  return { ...node, children, properties };
};

/** 本文を、本文の CSS が当たる要素で包み、外へのリンクを、書きかけの画面を残すよう別のタブで開くリンクにする。 */
export const toPreviewTree = ({ children }: BodyTree): BodyTree => ({
  type: "root",
  children: [
    {
      type: "element",
      tagName: "div",
      properties: { className: ["markdown"] }, // 本文の CSS が当たる class
      children: children.flatMap((child) =>
        child.type === "doctype" ? [] : [openLinksInNewTab(child)],
      ),
    },
  ],
});
