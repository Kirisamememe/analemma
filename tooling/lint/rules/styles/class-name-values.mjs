import {
  bindingOf,
  CLASS_ATTRIBUTE,
  CLASS_OPTION,
  constDeclarator,
  propertyKey,
} from "./bindings.mjs";
import {
  isChosenOnSite,
  isStaticString,
  isStaticStringExpression,
} from "./class-strings.mjs";
import { isClassVariable } from "./class-variables.mjs";
import { isUiClassFunction } from "./modules.mjs";
import { isImportedSlots, isTvCall, isTvFunction } from "./tv-functions.mjs";

const isForwardedClassName = (expression, context) => {
  if (expression.type === "Identifier") {
    const binding = bindingOf(expression, context);

    if (
      binding?.definition.type !== "Parameter" ||
      binding.variable.references.some((reference) => reference.isWrite())
    ) {
      return false;
    }

    const { name } = binding.definition;

    const propNode =
      name.parent?.type === "AssignmentPattern"
        ? name.parent.parent
        : name.parent;

    if (
      propNode?.type !== "Property" ||
      propNode.parent?.type !== "ObjectPattern"
    ) {
      return false;
    }

    const key = propertyKey(propNode);

    return key !== undefined && CLASS_ATTRIBUTE.test(key);
  }

  return (
    expression.type === "MemberExpression" &&
    !expression.computed &&
    expression.object.type === "Identifier" &&
    expression.property.type === "Identifier" &&
    CLASS_ATTRIBUTE.test(expression.property.name) &&
    bindingOf(expression.object, context)?.definition.type === "Parameter"
  );
};

const isClassValue = (expression, context) =>
  isChosenOnSite(
    expression,
    (leaf) =>
      isStaticStringExpression(leaf) || isCheckedExpression(leaf, context),
  );

const hasOwnString = (expression) => {
  switch (expression.type) {
    case "Literal":
      return typeof expression.value === "string";
    case "TemplateLiteral":
      return true;
    case "ConditionalExpression":
      return (
        hasOwnString(expression.consequent) ||
        hasOwnString(expression.alternate)
      );
    case "LogicalExpression":
      return hasOwnString(expression.left) || hasOwnString(expression.right);
    case "ArrayExpression":
      return expression.elements.some(
        (element) => element !== null && hasOwnString(element),
      );
    default:
      return false;
  }
}; // 呼び出しの中に置かず、その場に書いた文字列があるか

const hasNoClassString = ({ properties }) =>
  properties.every(
    (property) =>
      !CLASS_OPTION.test(propertyKey(property) ?? "") ||
      !hasOwnString(property.value),
  );

const isOnlyPassed = (identifier, context) => {
  const binding = bindingOf(identifier, context);

  return (
    binding?.variable.references.every(
      ({ identifier: used }) =>
        used === binding.definition.name ||
        (used.parent.type === "CallExpression" && used.parent.callee !== used),
    ) === true
  );
}; // 呼び出しに渡すほかに使わない(書き換えない)

const isCheckedOptions = (argument, context) => {
  if (argument.type === "Identifier") {
    const declarator = constDeclarator(argument, context);

    return (
      declarator?.id.type === "Identifier" &&
      declarator.init?.type === "ObjectExpression" &&
      hasNoClassString(declarator.init) &&
      isOnlyPassed(argument, context) &&
      isCheckedOptions(declarator.init, context)
    );
  } // 変数で渡す option の文字列は、検査が読まない

  return (
    argument.type === "ObjectExpression" &&
    argument.properties.every((property) => {
      const key = propertyKey(property);

      return (
        key !== undefined &&
        (!CLASS_OPTION.test(key) || isClassValue(property.value, context))
      );
    })
  );
}; // className の option も、className と同じ決まり

const isCreatingCall = ({ callee, arguments: options }, context) =>
  (isTvCall(callee, context) ||
    (callee.type === "Identifier" && isTvFunction(callee, context))) &&
  options.every((option) => isCheckedOptions(option, context));

const isSlot = (callee, context) => {
  if (callee.type === "Identifier") {
    const declarator = constDeclarator(callee, context);

    return (
      declarator?.id.type === "ObjectPattern" &&
      declarator.init?.type === "CallExpression" &&
      isCreatingCall(declarator.init, context)
    );
  }

  if (
    callee.type !== "MemberExpression" ||
    callee.computed ||
    callee.object.type !== "Identifier"
  ) {
    return false;
  }

  const declarator = constDeclarator(callee.object, context);

  if (declarator === undefined) {
    return isImportedSlots(callee.object, context);
  }

  return (
    declarator.id.type === "Identifier" &&
    declarator.init?.type === "CallExpression" &&
    isCreatingCall(declarator.init, context)
  );
}; // 分割代入か、オブジェクトのプロパティの slots

const isMerge = (callee, context) =>
  callee.type === "Identifier" &&
  callee.name === "merge" &&
  isUiClassFunction(callee, context);

const isCheckedCall = ({ callee, arguments: values }, context) => {
  if (isMerge(callee, context)) {
    return values.every((value) => isClassValue(value, context));
  }

  return (
    ((callee.type === "Identifier" && isTvFunction(callee, context)) ||
      isSlot(callee, context)) &&
    values.every((value) => isCheckedOptions(value, context))
  );
}; // class の検査が中身を読める関数の呼び出し

const isCheckedExpression = (expression, context) => {
  if (expression.type === "CallExpression") {
    return isCheckedCall(expression, context);
  }

  if (expression.type === "ArrowFunctionExpression") {
    return (
      expression.body.type === "CallExpression" &&
      isCheckedCall(expression.body, context)
    );
  }

  if (expression.type === "ArrayExpression") {
    return expression.elements.every(
      (element) =>
        element !== null &&
        element.type !== "SpreadElement" &&
        isClassValue(element, context),
    );
  }

  return (
    isForwardedClassName(expression, context) ||
    isClassVariable(expression, context)
  );
};

/** 部品の className の値が、class の検査が中身を読める形か。 */
export const isCheckedClassName = (value, context) =>
  isStaticString(value) ||
  (value.type === "JSXExpressionContainer" &&
    isClassValue(value.expression, context));
