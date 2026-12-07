const PROCEDURE_BASES = new Set([
  "publicProcedures",
  "authProcedures",
  "deployProcedures",
  "adminProcedures",
]);

const PROCEDURES_MODULE =
  /^(?:@\/procedures|\.{1,2}\/.*\/procedures(?:\.ts)?)$/v;

const rootIdentifierOf = (node) => {
  let current = node;

  while (
    current?.type === "MemberExpression" ||
    current?.type === "CallExpression"
  ) {
    current =
      current.type === "MemberExpression" ? current.object : current.callee;
  }

  return current?.type === "Identifier" ? current.name : undefined;
};

/** 1つのファイルに複数の procedure を置くのを止めるルール。 */
const rule = {
  meta: {
    type: "problem",
    docs: {
      description: "Allow at most one oRPC procedure handler per file",
    },
    schema: [],
  },
  /** import と handler 呼び出しを走査する。 */
  create: (context) => {
    const bases = new Set();
    let count = 0;

    const collectImport = (node) => {
      if (
        node.source?.type !== "Literal" ||
        typeof node.source.value !== "string" ||
        !PROCEDURES_MODULE.test(node.source.value)
      ) {
        return;
      }

      for (const specifier of node.specifiers) {
        if (
          specifier.type === "ImportSpecifier" &&
          specifier.imported?.type === "Identifier" &&
          PROCEDURE_BASES.has(specifier.imported.name) &&
          specifier.local?.name !== undefined
        ) {
          bases.add(specifier.local.name);
        }
      }
    };

    const checkCall = (node) => {
      const { callee } = node;

      if (
        callee?.type !== "MemberExpression" ||
        callee.computed ||
        callee.property?.type !== "Identifier" ||
        callee.property.name !== "handler"
      ) {
        return;
      }

      const root = rootIdentifierOf(callee.object);

      if (root === undefined || !bases.has(root)) return;

      count += 1;

      if (count > 1) {
        context.report({
          node: callee.property,
          message: "1つのファイルには procedure を1つだけ置いてください。",
        });
      }
    };

    return {
      ImportDeclaration: collectImport,
      CallExpression: checkCall,
    };
  },
};

export default rule;
