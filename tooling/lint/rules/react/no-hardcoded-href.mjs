const isHardcodedPath = (value) => {
  if (value === null || value === undefined) return false;

  if (value.type === "Literal") {
    return typeof value.value === "string" && value.value.startsWith("/");
  }

  if (value.type !== "JSXExpressionContainer") return false;

  const { expression } = value;

  if (expression.type === "Literal") {
    return (
      typeof expression.value === "string" && expression.value.startsWith("/")
    );
  }

  if (expression.type === "TemplateLiteral") {
    const first = expression.quasis[0]?.value?.raw;

    return typeof first === "string" && first.startsWith("/");
  }

  return false;
};

/** 管理画面の JSX で href にパス文字列を直書きするのを止めるルール。 */
const rule = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow hardcoded path strings in JSX href attributes in apps/admin",
    },
    schema: [],
  },
  /** JSX の属性を走査する。 */
  create: (context) => ({
    JSXAttribute(node) {
      if (node.name?.type !== "JSXIdentifier" || node.name.name !== "href") {
        return;
      }

      if (!isHardcodedPath(node.value)) return;

      context.report({
        node,
        message:
          "管理画面では href にパスの文字列を直書きせず、RouteLink か router.buildLocation(…).href を使ってください。",
      });
    },
  }),
};

export default rule;
