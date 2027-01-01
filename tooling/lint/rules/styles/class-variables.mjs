import { constDeclarator, propertyKey, withoutAssertion } from "./bindings.mjs";
import { isStringChoice } from "./class-strings.mjs";

const CLASS_VARIABLE = /^.+ClassNames?$/v; // 設定の、変数の selector と同じ名前

const isStringList = (expression) =>
  isStringChoice(expression) ||
  (expression.type === "ArrayExpression" &&
    expression.elements.every(
      (element) =>
        element !== null &&
        element.type !== "SpreadElement" &&
        isStringChoice(element),
    ));

const isStringTable = (expression) =>
  expression.type === "ObjectExpression" &&
  expression.properties.every(
    (property) =>
      propertyKey(property) !== undefined && isStringChoice(property.value),
  );

/** 名前が ClassName(s) の、同じファイルの const に書いた値。 */
export const classVariableInit = (identifier, context) => {
  const declarator = constDeclarator(identifier, context);

  return declarator?.id.type === "Identifier" &&
    CLASS_VARIABLE.test(declarator.id.name) &&
    declarator.init !== null
    ? withoutAssertion(declarator.init)
    : undefined;
};

/** class の検査が中身を読める、同じファイルの const の変数か、文字列の一覧をキーで参照する式か。 */
export const isClassVariable = (expression, context) => {
  if (expression.type === "Identifier") {
    const init = classVariableInit(expression, context);

    return init !== undefined && isStringList(init);
  }

  if (
    expression.type !== "MemberExpression" ||
    expression.object.type !== "Identifier"
  ) {
    return false;
  }

  const init = classVariableInit(expression.object, context);

  return init !== undefined && isStringTable(init);
};
