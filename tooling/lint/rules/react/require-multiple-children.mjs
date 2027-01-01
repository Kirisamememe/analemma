const LAYOUT_COMPONENTS = new Set(["VStack", "HStack", "Grid", "ZStack"]);
const NATIVE_ELEMENT = /^[a-z]/v;
const GRID_CLASS = /(?:^|[\s:])(?:inline-)?grid(?:\s|$)/v;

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

const classStringsIn = (node) => {
  switch (node?.type) {
    case "Literal":
      return typeof node.value === "string" ? [node.value] : [];
    case "TemplateLiteral":
      return [
        ...node.quasis.map(({ value }) => value.cooked ?? ""),
        ...node.expressions.flatMap((part) => classStringsIn(part)),
      ];
    case "JSXExpressionContainer":
      return classStringsIn(node.expression);
    case "ArrayExpression":
      return node.elements.flatMap((element) => classStringsIn(element));
    case "ConditionalExpression":
      return [node.consequent, node.alternate].flatMap((branch) =>
        classStringsIn(branch),
      );
    case "LogicalExpression":
      return [
        ...(node.operator === "&&" ? [] : classStringsIn(node.left)),
        ...classStringsIn(node.right),
      ];
    case "CallExpression":
      return node.callee.name === "merge"
        ? node.arguments.flatMap((argument) => classStringsIn(argument))
        : [];
    default:
      return [];
  }
}; // 条件で比べる文字列や、tv に渡す値は class ではないので集めない

const hasGridClass = (attributes) =>
  attributes
    .filter(
      ({ type, name }) => type === "JSXAttribute" && name.name === "className",
    )
    .flatMap(({ value }) => classStringsIn(value))
    .some((value) => GRID_CLASS.test(value));

/** 子が1つだけの要素に、並べるための部品や grid を使うのを止めるルール。 */
const rule = {
  meta: {
    type: "problem",
    docs: {
      description:
        "静的な子が1つだけの VStack・HStack・Grid・ZStack と、子が無いか1つだけの grid の class を禁止する。",
    },
    schema: [],
  },
  /** JSX 要素を走査する。 */
  create: (context) => ({
    JSXElement(node) {
      const { name: element, attributes } = node.openingElement;

      if (element.type !== "JSXIdentifier") {
        return;
      }

      const { name } = element;
      const count = countStaticChildren(node.children);

      if (LAYOUT_COMPONENTS.has(name) && count === 1) {
        context.report({
          node: node.openingElement,
          message: `<${name}> は複数の要素を並べるか重ねる部品です。子が1つなら使わず、高さを広げるなら h-full、端に寄せるなら子の self-end、中央寄せなら Center のように、目的を直接書いてください。`,
        });
      }

      if (
        NATIVE_ELEMENT.test(name) &&
        (count === 0 || count === 1) &&
        hasGridClass(attributes)
      ) {
        context.report({
          node: node.openingElement,
          message:
            "grid は複数の要素を並べるか重ねるときに使います。子が1つなら使わず、高さを広げるなら h-full、中央寄せなら Center のように、目的を直接書いてください。grid の列は中身の幅まで広がるので、中身が切れることもあります。",
        });
      }
    },
  }),
};

export default rule;
