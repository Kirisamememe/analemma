import { bindingOf, CLASS_ATTRIBUTE, propertyKey } from "./bindings.mjs";
import {
  isChosenOnSite,
  isStaticString,
  isStaticStringExpression,
} from "./class-strings.mjs";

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

const isCheckedExpression = (expression, context) => {
  if (expression.type === "CallExpression") {
    return true;
  }

  if (expression.type === "ArrowFunctionExpression") {
    return expression.body.type === "CallExpression";
  }

  if (expression.type === "ArrayExpression") {
    return expression.elements.every(
      (element) =>
        element !== null &&
        element.type !== "SpreadElement" &&
        isClassValue(element, context),
    );
  }

  return isForwardedClassName(expression, context);
};

/** 部品の className の値が、class の検査が中身を読める形か。 */
export const isCheckedClassName = (value, context) =>
  isStaticString(value) ||
  (value.type === "JSXExpressionContainer" &&
    isClassValue(value.expression, context));
