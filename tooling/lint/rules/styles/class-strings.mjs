const isEmptyValue = (expression) =>
  (expression.type === "Identifier" && expression.name === "undefined") ||
  (expression.type === "Literal" && expression.value === null);

const isSpaced = ({ quasis }) =>
  quasis.every(({ value }, index) => {
    const first = index === 0;
    const last = index === quasis.length - 1;

    return (
      (last || (first && value.raw === "") || /\s$/v.test(value.raw)) &&
      (first || (last && value.raw === "") || /^\s/v.test(value.raw))
    );
  }); // 補間の前後が、空白か文字列の端か

/** 文字列のリテラルか、補間の無いテンプレートリテラルか。 */
export const isStaticStringExpression = (expression) =>
  (expression.type === "Literal" && typeof expression.value === "string") ||
  (expression.type === "TemplateLiteral" &&
    expression.expressions.length === 0);

/** JSX の属性の値が、文字列だけか(値の無い属性を含む)。 */
export const isStaticString = (value) => {
  if (value === null) {
    return true;
  }

  if (value.type === "Literal") {
    return typeof value.value === "string";
  }

  if (value.type !== "JSXExpressionContainer") {
    return false;
  }

  return isStaticStringExpression(value.expression);
};

/** その場の条件の枝とテンプレートリテラルを開き、末端がどれも isLeaf に当たるか。 */
export const isChosenOnSite = (expression, isLeaf) => {
  if (expression.type === "ConditionalExpression") {
    return (
      isChosenOnSite(expression.consequent, isLeaf) &&
      isChosenOnSite(expression.alternate, isLeaf)
    );
  }

  if (expression.type === "LogicalExpression") {
    return (
      (expression.operator === "&&" ||
        isChosenOnSite(expression.left, isLeaf)) &&
      isChosenOnSite(expression.right, isLeaf)
    );
  }

  if (expression.type === "TemplateLiteral") {
    return (
      isSpaced(expression) &&
      expression.expressions.every((part) =>
        isChosenOnSite(part, isStaticStringExpression),
      )
    );
  }

  return isEmptyValue(expression) || isLeaf(expression);
};

/** 文字列か、文字列をその場で選ぶ式か。 */
export const isStringChoice = (expression) =>
  isChosenOnSite(expression, isStaticStringExpression);

/** JSX の属性の値が、文字列か、文字列をその場で選ぶ式か。 */
export const isReadableString = (value) =>
  isStaticString(value) ||
  (value.type === "JSXExpressionContainer" && isStringChoice(value.expression));
