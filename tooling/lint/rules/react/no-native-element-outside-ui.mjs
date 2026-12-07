const LOWERCASE_TAG = /^[a-z]/v;

/** 管理画面の ui/ 外で、ネイティブ HTML タグの直書きを止めるルール。 */
const rule = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow native HTML elements outside ui/ directories in apps/admin",
    },
    schema: [],
  },
  /** JSX の開始タグを走査する。 */
  create: (context) => ({
    JSXOpeningElement(node) {
      if (
        node.name?.type !== "JSXIdentifier" ||
        !LOWERCASE_TAG.test(node.name.name)
      ) {
        return;
      }

      context.report({
        node,
        message: `ui/ の外ではネイティブ HTML タグ <${node.name.name}> を使わず、@analemma/ui か ui/ の部品を使ってください。`,
      });
    },
  }),
};

export default rule;
