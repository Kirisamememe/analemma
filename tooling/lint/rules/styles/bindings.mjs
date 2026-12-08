/** class を渡す属性と、受け取る props の名前。 */
export const CLASS_ATTRIBUTE = /^(?:class|className|.+ClassName)$/v;

/** tv で作った関数と slots に渡す、class の option の名前。 */
export const CLASS_OPTION = /^class(?:Name)?$/v;

/** オブジェクトのプロパティの名前(計算する名前なら undefined)。 */
export const propertyKey = (property) => {
  if (property.type !== "Property" || property.computed) {
    return undefined;
  }

  if (property.key.type === "Literal") {
    return String(property.key.value);
  }

  return property.key.type === "Identifier" ? property.key.name : undefined;
};

/** scope を外へたどって、名前の変数と、それを宣言した scope を探す。 */
export const findVariable = (scope, name) => {
  for (let current = scope; current !== null; current = current.upper) {
    const variable = current.set.get(name);

    if (variable !== undefined) {
      return { variable, scope: current };
    }
  }

  return undefined;
};

/** 識別子が指す変数と、それを宣言した場所。 */
export const bindingOf = (identifier, context) => {
  const found = findVariable(
    context.sourceCode.getScope(identifier),
    identifier.name,
  );

  const [definition] = found?.variable.defs ?? [];

  return definition === undefined
    ? undefined
    : { variable: found.variable, definition };
};

/** 識別子が指す、同じファイルの const の宣言子。 */
export const constDeclarator = (identifier, context) => {
  const definition = bindingOf(identifier, context)?.definition;

  return definition?.type === "Variable" && definition.parent.kind === "const"
    ? definition.node
    : undefined;
};
