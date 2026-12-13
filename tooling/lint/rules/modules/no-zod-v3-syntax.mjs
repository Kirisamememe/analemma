const ZOD_STRING_V3_METHODS = new Set([
  "email",
  "url",
  "uuid",
  "guid",
  "cuid",
  "cuid2",
  "ulid",
  "nanoid",
  "datetime",
  "date",
  "time",
  "duration",
  "ip",
  "cidr",
  "base64",
  "base64url",
  "jwt",
  "emoji",
]);

const ZOD_OBJECT_V3_METHODS = new Set(["strict", "passthrough", "merge"]);

const ZOD_OBJECT_FACTORIES = new Set(["object", "strictObject", "looseObject"]);

const isZodSource = (node) =>
  node.source?.type === "Literal" &&
  (node.source.value === "zod" || node.source.value === "zod/v4");

const rootExpressionOf = (node) => {
  let current = node;

  while (
    current?.type === "CallExpression" &&
    current.callee?.type === "MemberExpression" &&
    (current.callee.object?.type === "CallExpression" ||
      current.callee.object?.type === "Identifier")
  ) {
    if (
      current.callee.object.type === "Identifier" &&
      current.callee.property?.type === "Identifier" &&
      (current.callee.property.name === "string" ||
        ZOD_OBJECT_FACTORIES.has(current.callee.property.name))
    ) {
      return current;
    }

    current = current.callee.object;
  }

  return current;
};

const originOfExpression = (node, state) => {
  const root = rootExpressionOf(node);

  if (root === undefined || root === null) return undefined;

  if (root.type === "Identifier") {
    return state.variables.get(root.name);
  }

  if (root.type !== "CallExpression") return undefined;

  const { callee } = root;

  if (callee?.type === "Identifier") {
    if (state.bindings.string.has(callee.name)) return "string";

    if (state.bindings.object.has(callee.name)) return "object";

    return undefined;
  }

  if (
    callee?.type === "MemberExpression" &&
    !callee.computed &&
    callee.object?.type === "Identifier" &&
    state.bindings.namespaces.has(callee.object.name) &&
    callee.property?.type === "Identifier"
  ) {
    if (callee.property.name === "string") return "string";

    if (ZOD_OBJECT_FACTORIES.has(callee.property.name)) return "object";
  }

  return undefined;
};

/** zod 3 の古い書き方を止めるルール。 */
const rule = {
  meta: {
    type: "problem",
    docs: {
      description: "Disallow deprecated zod v3 syntax in favor of zod v4",
    },
    schema: [],
  },
  /** import・変数宣言・呼び出しを走査する。 */
  create: (context) => {
    const state = {
      bindings: {
        namespaces: new Set(),
        string: new Set(),
        object: new Set(),
        nativeEnum: new Set(),
      },
      variables: new Map(),
    };

    const collectImport = (node) => {
      if (!isZodSource(node)) return;

      for (const specifier of node.specifiers) {
        const local = specifier.local?.name;

        if (local === undefined) continue;

        if (
          specifier.type === "ImportNamespaceSpecifier" ||
          specifier.type === "ImportDefaultSpecifier"
        ) {
          state.bindings.namespaces.add(local);
        } else if (specifier.type === "ImportSpecifier") {
          const imported = specifier.imported?.name;

          if (imported === "z") state.bindings.namespaces.add(local);

          if (imported === "string") state.bindings.string.add(local);

          if (imported !== undefined && ZOD_OBJECT_FACTORIES.has(imported)) {
            state.bindings.object.add(local);
          }

          if (imported === "nativeEnum") state.bindings.nativeEnum.add(local);
        }
      }
    };

    const collectVariable = (node) => {
      if (node.id?.type !== "Identifier" || node.init === null) return;

      const origin = originOfExpression(node.init, state);

      if (origin !== undefined) {
        state.variables.set(node.id.name, origin);
      }
    };

    const checkCall = (node) => {
      const { callee } = node;

      if (
        callee?.type === "Identifier" &&
        state.bindings.nativeEnum.has(callee.name)
      ) {
        context.report({
          node,
          message:
            "zod 3 の nativeEnum() は使わず、zod 4 の z.enum() を使ってください。",
        });

        return;
      }

      if (
        callee?.type !== "MemberExpression" ||
        callee.computed ||
        callee.property?.type !== "Identifier"
      ) {
        return;
      }

      const method = callee.property.name;

      if (
        method === "nativeEnum" &&
        callee.object?.type === "Identifier" &&
        state.bindings.namespaces.has(callee.object.name)
      ) {
        context.report({
          node,
          message:
            "zod 3 の z.nativeEnum() は使わず、zod 4 の z.enum() を使ってください。",
        });

        return;
      }

      const origin = originOfExpression(callee.object, state);

      if (origin === "string" && ZOD_STRING_V3_METHODS.has(method)) {
        context.report({
          node: callee.property,
          message: `zod 3 の z.string().${method}() は使わず、zod 4 のトップレベル関数(z.${method}() や z.iso.${method}() など)を使ってください。`,
        });

        return;
      }

      if (origin === "object" && ZOD_OBJECT_V3_METHODS.has(method)) {
        context.report({
          node: callee.property,
          message: `zod 3 の z.object().${method}() は使わず、zod 4 の z.strictObject()・z.looseObject()・.extend() を使ってください。`,
        });
      }
    };

    return {
      ImportDeclaration: collectImport,
      VariableDeclarator: collectVariable,
      CallExpression: checkCall,
    };
  },
};

export default rule;
