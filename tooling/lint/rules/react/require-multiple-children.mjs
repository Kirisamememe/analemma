const STACK_COMPONENTS = new Set(["VStack", "HStack"]);

const countStaticChildren = (children) => {
  let count = 0;

  for (const child of children) {
    if (child.type === "JSXText") {
      if (child.value.trim() !== "") {
        count += 1;
      }

      continue;
    }

    if (child.type === "JSXExpressionContainer") {
      if (child.expression?.type === "JSXEmptyExpression") {
        continue;
      }

      return undefined;
    }

    if (child.type === "JSXElement") {
      count += 1;
      continue;
    }

    return undefined;
  }

  return count;
};

/** 単一の子しか持たない VStack・HStack を止めるルール。 */
const rule = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow VStack and HStack with a single static child element",
    },
    schema: [],
  },
  /** JSX 要素を走査する。 */
  create: (context) => ({
    JSXElement(node) {
      const name =
        node.openingElement?.name?.type === "JSXIdentifier"
          ? node.openingElement.name.name
          : undefined;

      if (name === undefined || !STACK_COMPONENTS.has(name)) {
        return;
      }

      if (countStaticChildren(node.children) !== 1) {
        return;
      }

      context.report({
        node: node.openingElement,
        message: `<${name}> は複数の要素を並べる部品です。単一の要素には使わず、中央寄せなら Center、不要ならラッパーを外してください。`,
      });
    },
  }),
};

export default rule;
