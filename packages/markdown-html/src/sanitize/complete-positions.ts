import type { ElementContent, Nodes, Root } from "hast";

/** 構文木のノードの、本文の中の位置。 */
type Position = NonNullable<Nodes["position"]>;

/** 始まりが無い位置は消し、終わりが無い位置は、始まりで終わらせる。 */
const completePosition = (
  position: Partial<Position> | undefined, // hast-util-raw は、型と違い、片方が欠けた位置を返す
): Position | undefined => {
  const start = position?.start;

  return start === undefined
    ? undefined
    : { start, end: position?.end ?? start };
};

const completeContent = (node: ElementContent): ElementContent => {
  const position = completePosition(node.position);

  return node.type === "element"
    ? {
        ...node,
        position,
        children: node.children.map((child) => completeContent(child)),
      }
    : { ...node, position };
};

/** `hast-util-raw` が作った構文木の、始まりか終わりが欠けた位置を直す。 */
export const completePositions = (root: Root): Root => ({
  ...root,
  children: root.children.map((child) =>
    child.type === "doctype" ? child : completeContent(child),
  ),
});
