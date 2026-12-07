const ALLOWED_ELEMENTS = new Set(["textarea", "input"]);

const enclosingJsxElementName = (node) => {
  let current = node.parent;

  while (current !== null && current !== undefined) {
    if (current.type === "JSXOpeningElement") {
      return current.name?.type === "JSXIdentifier" ? current.name.name : null;
    }

    current = current.parent;
  }

  return null;
};

/** 管理画面での typography() の直呼びを止め、Text や Heading を使わせるルール。 */
const rule = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow calling typography() directly in admin components except on native textarea/input controls",
    },
    schema: [],
  },
  /** AST の走査を返す。 */
  create: (context) => ({
    CallExpression(node) {
      if (
        node.callee?.type !== "Identifier" ||
        node.callee.name !== "typography"
      ) {
        return;
      }

      const element = enclosingJsxElementName(node);

      if (element !== null && ALLOWED_ELEMENTS.has(element)) {
        return;
      }

      context.report({
        node,
        message:
          "typography() を直呼びせず、Text や Heading を使ってください(textarea・input のネイティブ入力欄を除く)。",
      });
    },
  }),
};

export default rule;
