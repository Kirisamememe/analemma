const nameOf = (node) =>
  node?.type === "JSXElement" &&
  node.openingElement.name.type === "JSXIdentifier"
    ? node.openingElement.name.name
    : undefined;

const TRANSPARENT_PARENTS = new Set([
  "ConditionalExpression",
  "JSXExpressionContainer",
  "JSXFragment",
  "LogicalExpression",
]);

const drawnParentOf = (node) =>
  TRANSPARENT_PARENTS.has(node.parent?.type)
    ? drawnParentOf(node.parent)
    : node.parent;

/** Overlay の直下に Separator を置いて、領域の縁を描くのを止めるルール。 */
const rule = {
  meta: {
    type: "problem",
    docs: {
      description: "Disallow Separator as a direct child of Overlay",
    },
    schema: [],
  },
  /** JSX 要素を走査する。 */
  create: (context) => ({
    JSXElement(node) {
      if (
        nameOf(node) !== "Separator" ||
        nameOf(drawnParentOf(node)) !== "Overlay"
      ) {
        return;
      }

      context.report({
        node: node.openingElement,
        message:
          "Separator は、並べた2つのものの間に置く線です。領域の縁は、領域の要素に edge-t・edge-b・edge-l・edge-r を付けて描きます(packages/ui/DECISIONS.md の「枠と面の境界」)。",
      });
    },
  }),
};

export default rule;
