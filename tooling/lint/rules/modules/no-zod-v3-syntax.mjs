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

const isZodSource = (node) =>
  node.source?.type === "Literal" &&
  (node.source.value === "zod" || node.source.value === "zod/v4");

const rootCallOf = (node) => {
  let current = node;

  while (
    current?.type === "CallExpression" &&
    current.callee?.type === "MemberExpression" &&
    current.callee.object?.type === "CallExpression"
  ) {
    current = current.callee.object;
  }

  return current?.type === "CallExpression" ? current : undefined;
};

const zodOriginOf = (call, bindings) => {
  const { callee } = call;

  if (callee?.type === "Identifier") {
    if (bindings.string.has(callee.name)) return "string";

    if (bindings.object.has(callee.name)) return "object";

    return undefined;
  }

  if (
    callee?.type === "MemberExpression" &&
    !callee.computed &&
    callee.object?.type === "Identifier" &&
    bindings.namespaces.has(callee.object.name) &&
    callee.property?.type === "Identifier"
  ) {
    if (callee.property.name === "string") return "string";

    if (callee.property.name === "object") return "object";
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
  /** import と呼び出しを走査する。 */
  create: (context) => {
    const bindings = {
      namespaces: new Set(),
      string: new Set(),
      object: new Set(),
      nativeEnum: new Set(),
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
          bindings.namespaces.add(local);
        } else if (specifier.type === "ImportSpecifier") {
          const imported = specifier.imported?.name;

          if (imported === "z") bindings.namespaces.add(local);

          if (imported === "string") bindings.string.add(local);

          if (imported === "object") bindings.object.add(local);

          if (imported === "nativeEnum") bindings.nativeEnum.add(local);
        }
      }
    };

    const checkCall = (node) => {
      const { callee } = node;

      if (
        callee?.type === "Identifier" &&
        bindings.nativeEnum.has(callee.name)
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
        bindings.namespaces.has(callee.object.name)
      ) {
        context.report({
          node,
          message:
            "zod 3 の z.nativeEnum() は使わず、zod 4 の z.enum() を使ってください。",
        });

        return;
      }

      const root = rootCallOf(callee.object);

      if (root === undefined) return;

      const origin = zodOriginOf(root, bindings);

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
      CallExpression: checkCall,
    };
  },
};

export default rule;
