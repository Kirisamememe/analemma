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
import { classVariableInit, isClassVariable } from "./class-variables.mjs";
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

const isCheckedOptions = (argument, context) =>
  argument.type === "ObjectExpression" &&
  argument.properties.every((property) => {
    const key = propertyKey(property);

    return (
      key !== undefined &&
      (!CLASS_OPTION.test(key) || isClassValue(property.value, context))
    );
  }); // className の option も、className と同じ決まり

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

const isCallVariable = (expression, context) => {
  if (expression.type !== "Identifier") {
    return false;
  }

  const init = classVariableInit(expression, context);

  return init?.type === "CallExpression" && isCheckedCall(init, context);
}; // 検査が読める呼び出しの結果を入れた const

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
    isClassVariable(expression, context) ||
    isCallVariable(expression, context)
  );
};

/** 部品の className の値が、class の検査が中身を読める形か。 */
export const isCheckedClassName = (value, context) =>
  isStaticString(value) ||
  (value.type === "JSXExpressionContainer" &&
    isClassValue(value.expression, context));
