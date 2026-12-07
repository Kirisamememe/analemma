const PREFIXED_PROPS = /^[A-Z]\w*Props$/v;

/** コンポーネントの props 型名をそろえるルール。 */
const rule = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Require non-exported component props types to be named Props and exported ones to include a component prefix",
    },
    schema: [],
  },
  /** AST の走査を返す。 */
  create: (context) => ({
    TSTypeAliasDeclaration(node) {
      const name = node.id?.name;

      if (typeof name !== "string") {
        return;
      }

      const isExported = node.parent?.type === "ExportNamedDeclaration";

      if (!isExported && PREFIXED_PROPS.test(name)) {
        context.report({
          node: node.id,
          message:
            "export しないコンポーネントの props 型は Props にしてください。",
        });
      }

      if (isExported && name === "Props") {
        context.report({
          node: node.id,
          message:
            "export する props 型にはコンポーネント名の prefix を付けてください。",
        });
      }
    },
  }),
};

export default rule;
