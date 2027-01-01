import {
  CLASS_ATTRIBUTE,
  findVariable,
  isDeclaredBefore,
  propertyKey,
  withoutAssertion,
} from "./bindings.mjs";
import { isCheckedClassName } from "./class-name-values.mjs";
import { isReadableString } from "./class-strings.mjs";

const attributeName = (node) =>
  node.name.type === "JSXIdentifier" ? node.name.name : undefined;

const ARIA_LIBRARIES = new Set([
  "react-aria",
  "react-aria-components",
  "react-stately",
]);

const PLAIN_ARIA_PROPS = new Map([["useDrop", new Set(["dropProps"])]]); // 見た目の props を返さないと確かめた、hook と値

const READ_ONLY_USES = new Set(["JSXSpreadAttribute", "SpreadElement"]);

const isStyleKey = (key) => key === "style" || CLASS_ATTRIBUTE.test(key);

const ariaHookName = (init, scope) => {
  if (init?.type !== "CallExpression" || init.callee.type !== "Identifier") {
    return undefined;
  }

  const [definition] =
    findVariable(scope, init.callee.name)?.variable.defs ?? [];

  if (
    definition?.type !== "ImportBinding" ||
    !ARIA_LIBRARIES.has(definition.parent.source.value) ||
    definition.node.type !== "ImportSpecifier"
  ) {
    return undefined;
  }

  const { imported } = definition.node;

  return imported.type === "Identifier" ? imported.name : imported.value;
};

const destructuredKey = (pattern, name) => {
  const property = pattern.properties.find(
    (candidate) =>
      candidate.type === "Property" &&
      candidate.value.type === "Identifier" &&
      candidate.value.name === name,
  );

  return property === undefined ? undefined : propertyKey(property);
};

const isOnlySpread = (variable, declared) =>
  variable.references.every(
    ({ identifier }) =>
      identifier === declared || READ_ONLY_USES.has(identifier.parent.type),
  );

const isPlainProps = (value, scope) => {
  const node = withoutAssertion(value);

  if (node.type === "ConditionalExpression") {
    return (
      isPlainProps(node.consequent, scope) &&
      isPlainProps(node.alternate, scope)
    );
  }

  if (node.type === "ObjectExpression") {
    return node.properties.every((property) => {
      if (property.type === "SpreadElement") {
        return isPlainProps(property.argument, scope);
      }

      const key = propertyKey(property);

      return key !== undefined && !isStyleKey(key);
    });
  }

  if (node.type !== "Identifier") {
    return false;
  }

  const found = findVariable(scope, node.name);
  const [definition] = found?.variable.defs ?? [];

  if (
    definition?.type !== "Variable" ||
    definition.parent.kind !== "const" ||
    !isDeclaredBefore(definition.node, node)
  ) {
    return false;
  }

  const { id, init } = definition.node;

  if (!isOnlySpread(found.variable, definition.name)) {
    return false;
  }

  if (id.type === "ObjectPattern") {
    const hook = ariaHookName(init, found.scope);
    const key = destructuredKey(id, node.name);

    return PLAIN_ARIA_PROPS.get(hook)?.has(key) === true;
  }

  return (
    init !== null &&
    withoutAssertion(init).type !== "Identifier" &&
    isPlainProps(init, found.scope)
  );
};

const checkScreen = (context, node) => {
  const name = attributeName(node);

  if (name === "style") {
    context.report({ node, messageId: "styleOutsideUi" });
  } else if (
    name !== undefined &&
    CLASS_ATTRIBUTE.test(name) &&
    !isReadableString(node.value)
  ) {
    context.report({ node, messageId: "dynamicClassName" });
  }
};

const checkUnstyled = (context, node) => {
  const name = attributeName(node);

  if (name === "style") {
    context.report({ node, messageId: "styleOutsideUi" });
  } else if (name !== undefined && CLASS_ATTRIBUTE.test(name)) {
    context.report({ node, messageId: "classOutsideUi" });
  }
};

const checkDesignSystem = (context, node) => {
  const name = attributeName(node);

  if (
    name !== undefined &&
    CLASS_ATTRIBUTE.test(name) &&
    !isCheckedClassName(node.value, context)
  ) {
    context.report({ node, messageId: "uncheckedClassName" });
  }
};

const checkUi = (context, node) => {
  if (attributeName(node) !== "style") {
    checkDesignSystem(context, node);

    return;
  }

  const expression =
    node.value?.type === "JSXExpressionContainer"
      ? node.value.expression
      : undefined;

  if (expression?.type !== "ObjectExpression") {
    context.report({ node, messageId: "styleNotObject" });

    return;
  }

  for (const property of expression.properties) {
    const key = propertyKey(property);

    if (key === undefined || !key.startsWith("--")) {
      context.report({ node: property, messageId: "styleNotCustomProperty" });
    }
  }
};

const CHECKS = {
  screen: checkScreen,
  unstyled: checkUnstyled,
  ui: checkUi,
  "design-system": checkDesignSystem,
};

const stylingBoundary = {
  meta: {
    type: "problem",
    docs: {
      description:
        "画面のコードでは、style と、class の検査が中身を読めない className を止める。features と components の ui/ の外では、className と style をすべて止める。ui/ では、className を検査できる形に、style を CSS 変数だけに限る。packages/ui では、style を止めない。どこでも、中身を検査できない JSX の props の spread を止める。",
    },
    schema: [
      {
        type: "object",
        additionalProperties: false,
        required: ["area"],
        properties: {
          area: { enum: ["screen", "unstyled", "ui", "design-system"] },
        },
      },
    ],
    messages: {
      dynamicClassName:
        "画面のコードの className には、文字列のリテラルと、それをその場の条件(? :・&&・||・??)やテンプレートリテラル(補間の前後は空白で区切る)で選ぶ式だけを渡します。変数や関数の値と、補間につなげて作る class は、class の検査が中身を読めません。見た目を変えるときは、ui/ の部品の props を使います。",
      classOutsideUi:
        "features と components の ui/ の外では、class を書きません。見た目は packages/ui の部品の props で選び、class が要るなら ui/ に部品を置きます。",
      uncheckedClassName:
        "部品の className には、次の4つと、それらをその場の条件(? :・&&・||・??)やテンプレートリテラル(補間の前後は空白で区切る)で選ぶ式を渡します。(1) 文字列のリテラルと、文字列の配列。(2) 受け取った className の転送。(3) @analemma/ui の merge と、その tv で作った関数と slots の呼び出し(render props なら、呼び出しを返す関数)。(4) 同じファイルの、使う所より前の const で、名前が …ClassName(s) の変数。中身は、文字列・文字列の配列・(3) の呼び出しの結果か、xClassNames[key] のようにキーで参照する文字列の一覧にします。merge の引数と、tv で作った関数に渡す className の option も、同じ形にし、option はその場に書きます。ほかの変数・ほかの関数・補間につなげて作る class は、class の検査が中身を読めません。",
      spread:
        "JSX の props に spread できるのは、次の2つだけです。(1) className・style・…ClassName を含まないオブジェクト(その場に書くか、同じファイルの、使う所より前の const に書き、後から書き換えないもの)。(2) 見た目の props を返さないと確かめた、React Aria の hook の値。中身を検査できない値を渡すと、className や style が検査をすり抜けます。",
      styleOutsideUi:
        "style は ui/ の部品の中でだけ使います。画面のコードは、部品の props を使います。",
      styleNotObject:
        "style には、その場に書いたオブジェクトを渡します(キーを検査できるように)。",
      styleNotCustomProperty:
        "style に書けるのは、`--` で始まる CSS 変数だけです。見た目は class で書きます。",
    },
  },
  /** JSX の属性を、場所ごとの決まりで確かめる。 */
  create(context) {
    const [{ area }] = context.options;
    const check = CHECKS[area];

    return {
      JSXAttribute(node) {
        check(context, node);
      },
      JSXSpreadAttribute(node) {
        const scope = context.sourceCode.getScope(node);

        if (!isPlainProps(node.argument, scope)) {
          context.report({ node, messageId: "spread" });
        }
      },
    };
  },
};

export default stylingBoundary;
