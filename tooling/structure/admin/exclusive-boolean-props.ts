import { parseSync } from "oxc-parser";

import type { SourceFile } from "../source-file";

const COMPONENT_PATH = /^(?:apps\/admin|packages\/ui)\/src\/.+\.tsx$/v;
const EXCLUDED_PATH = /\/(?:__tests__|testing|specimens)\//v;
const CONTROLLED_PREFIX = /^default([A-Z]\w*)$/v;
const UTILITY_PREFIX = /^(?:[a-z0-9\-]+:)*(gap-[xy]|bg|text|rounded|border)-/v;

type AstNode = {
  /** ノードの種別。 */
  readonly type: string;
  /** 識別子。 */
  readonly id?: unknown;
  /** 名前。 */
  readonly name?: unknown;
  /** キー。 */
  readonly key?: unknown;
  /** 値。 */
  readonly value?: unknown;
  /** 初期値。 */
  readonly init?: unknown;
  /** 本体。 */
  readonly body?: unknown;
  /** 宣言。 */
  readonly declaration?: unknown;
  /** 宣言の配列。 */
  readonly declarations?: unknown;
  /** 型注釈。 */
  readonly typeAnnotation?: unknown;
  /** ユニオンの要素。 */
  readonly types?: unknown;
  /** 式。 */
  readonly expression?: unknown;
  /** 演算子。 */
  readonly operator?: unknown;
  /** 単項演算の引数。 */
  readonly argument?: unknown;
  /** JSX 属性。 */
  readonly attributes?: unknown;
  /** 左辺。 */
  readonly left?: unknown;
  /** 右辺。 */
  readonly right?: unknown;
  /** 条件式。 */
  readonly test?: unknown;
  /** 真の分岐。 */
  readonly consequent?: unknown;
  /** 偽の分岐。 */
  readonly alternate?: unknown;
};

/** 排他的な boolean props の検出結果。 */
export type ExclusiveBooleanFinding = {
  /** コンポーネントの定義ファイル。 */
  readonly path: string;
  /** コンポーネント名。 */
  readonly component: string;
  /** 排他的な boolean props の組。 */
  readonly pair: readonly [string, string];
  /** 排他と判断した根拠。 */
  readonly reason: string;
};

type ComponentDef = {
  /** 定義ファイルのパス。 */
  readonly path: string;
  /** コンポーネント名。 */
  readonly name: string;
  /** Props に定義された boolean プロパティ一覧。 */
  readonly booleans: readonly string[];
  /** ファイルの AST。 */
  readonly program: AstNode;
};

type PropUsage =
  | { /** 静的に false。 */ readonly kind: "false" }
  | { /** 静的に true。 */ readonly kind: "true" }
  | {
      /** 識別子。 */ readonly kind: "ident";
      /** 名前。 */ readonly name: string;
    }
  | {
      /** 否定の識別子。 */ readonly kind: "not-ident";
      /** 元の名前。 */ readonly name: string;
    }
  | { /** その他の動的な式。 */ readonly kind: "dynamic" };

type CallSite = {
  /** コンポーネント名。 */
  readonly component: string;
  /** 渡された属性ごとの評価分類。 */
  readonly props: ReadonlyMap<string, PropUsage>;
};

type PairCheck = {
  /** 調べる boolean props の組。 */
  readonly pair: readonly [string, string];
  /** 呼び出し箇所の一覧。 */
  readonly calls: readonly CallSite[];
};

const isNode = (value: unknown): value is AstNode =>
  typeof value === "object" &&
  value !== null &&
  "type" in value &&
  typeof value.type === "string";

const identName = (value: unknown): string | undefined =>
  isNode(value) &&
  (value.type === "Identifier" || value.type === "JSXIdentifier") &&
  typeof value.name === "string"
    ? value.name
    : undefined;

const negatedIdentName = (value: unknown): string | undefined =>
  isNode(value) && value.type === "UnaryExpression" && value.operator === "!"
    ? identName(value.argument)
    : undefined;

const walk = (node: AstNode, visit: (current: AstNode) => void): void => {
  visit(node);

  for (const value of Object.values(node)) {
    if (Array.isArray(value)) {
      for (const item of value) {
        if (isNode(item)) walk(item, visit);
      }
    } else if (isNode(value)) {
      walk(value, visit);
    }
  }
};

const isBooleanType = (node: unknown): boolean => {
  if (!isNode(node)) return false;

  if (node.type === "TSBooleanKeyword") return true;

  return (
    node.type === "TSUnionType" &&
    Array.isArray(node.types) &&
    node.types.some((member) => isBooleanType(member))
  );
};

const extractBooleanProps = (program: AstNode): readonly string[] => {
  const names = new Set<string>();

  walk(program, (node) => {
    const aliasName =
      node.type === "TSTypeAliasDeclaration" ? identName(node.id) : undefined;

    if (
      aliasName === undefined ||
      (aliasName !== "Props" && !aliasName.endsWith("Props"))
    ) {
      return;
    }

    walk(node, (inner) => {
      const propName =
        inner.type === "TSPropertySignature" ? identName(inner.key) : undefined;

      if (
        propName !== undefined &&
        isNode(inner.typeAnnotation) &&
        isBooleanType(inner.typeAnnotation.typeAnnotation)
      ) {
        names.add(propName);
      }
    });
  });

  return [...names].toSorted();
};

const extractExportedComponent = (program: AstNode): string | undefined => {
  if (!Array.isArray(program.body)) return undefined;

  for (const stmt of program.body) {
    if (!isNode(stmt) || stmt.type !== "ExportNamedDeclaration") continue;

    const decl = stmt.declaration;

    if (!isNode(decl) || !Array.isArray(decl.declarations)) continue;

    for (const item of decl.declarations) {
      const name = isNode(item) ? identName(item.id) : undefined;

      if (name !== undefined && /^[A-Z]/v.test(name)) return name;
    }
  }

  return undefined;
};

const collectNegatedVars = (program: AstNode): ReadonlyMap<string, string> => {
  const map = new Map<string, string>();

  walk(program, (node) => {
    if (node.type !== "VariableDeclarator") return;

    const name = identName(node.id);
    const negated = negatedIdentName(node.init);

    if (name !== undefined && negated !== undefined) map.set(name, negated);
  });

  return map;
};

const classifyAttrValue = (
  value: unknown,
  negatedVars: ReadonlyMap<string, string>,
): PropUsage => {
  if (value === null || value === undefined) return { kind: "true" };

  if (!isNode(value) || value.type !== "JSXExpressionContainer") {
    return { kind: "dynamic" };
  }

  const expr = value.expression;

  if (
    isNode(expr) &&
    expr.type === "Literal" &&
    typeof expr.value === "boolean"
  ) {
    return expr.value ? { kind: "true" } : { kind: "false" };
  }

  const id = identName(expr);

  if (id !== undefined) {
    const negatedOf = negatedVars.get(id);

    return negatedOf === undefined
      ? { kind: "ident", name: id }
      : { kind: "not-ident", name: negatedOf };
  }

  const negated = negatedIdentName(expr);

  return negated === undefined
    ? { kind: "dynamic" }
    : { kind: "not-ident", name: negated };
};

const collectCallSites = (program: AstNode): readonly CallSite[] => {
  const negatedVars = collectNegatedVars(program);
  const sites: CallSite[] = [];

  walk(program, (node) => {
    const component =
      node.type === "JSXOpeningElement" ? identName(node.name) : undefined;

    if (component === undefined || !/^[A-Z]/v.test(component)) return;

    const props = new Map<string, PropUsage>();

    if (Array.isArray(node.attributes)) {
      for (const attr of node.attributes) {
        const propName =
          isNode(attr) && attr.type === "JSXAttribute"
            ? identName(attr.name)
            : undefined;

        if (propName !== undefined && isNode(attr)) {
          props.set(propName, classifyAttrValue(attr.value, negatedVars));
        }
      }
    }

    sites.push({ component, props });
  });

  return sites;
};

const isNegationPair = (left: PropUsage, right: PropUsage): boolean =>
  (left.kind === "ident" &&
    right.kind === "not-ident" &&
    left.name === right.name) ||
  (right.kind === "ident" &&
    left.kind === "not-ident" &&
    left.name === right.name);

const isDefaultPair = (first: string, second: string): boolean => {
  const suffix = CONTROLLED_PREFIX.exec(first)?.[1];

  if (suffix === undefined) return false;

  const lower = `${suffix.slice(0, 1).toLowerCase()}${suffix.slice(1)}`;

  return second === `is${suffix}` || second === lower;
};

const collectConditionPrefixes = (
  program: AstNode,
  propName: string,
): ReadonlySet<string> => {
  const prefixes = new Set<string>();

  const collectStrings = (subtree: AstNode): void => {
    walk(subtree, (node) => {
      if (node.type !== "Literal" || typeof node.value !== "string") return;

      for (const token of node.value.split(/\s+/v)) {
        const prefix = UTILITY_PREFIX.exec(token)?.[1];

        if (prefix !== undefined) prefixes.add(prefix);
      }
    });
  };

  walk(program, (node) => {
    if (
      node.type === "LogicalExpression" &&
      node.operator === "&&" &&
      identName(node.left) === propName &&
      isNode(node.right)
    ) {
      collectStrings(node.right);
    }

    if (
      node.type === "ConditionalExpression" &&
      identName(node.test) === propName &&
      isNode(node.consequent)
    ) {
      collectStrings(node.consequent);
    }
  });

  return prefixes;
};

const hasExclusiveBranch = (
  program: AstNode,
  [left, right]: readonly [string, string],
): boolean => {
  let found = false;

  walk(program, (node) => {
    if (found) return;

    if (
      (node.type === "ConditionalExpression" || node.type === "IfStatement") &&
      isNode(node.alternate) &&
      node.alternate.type === node.type
    ) {
      const first = identName(node.test);
      const second = identName(node.alternate.test);

      if (
        (first === left && second === right) ||
        (first === right && second === left)
      ) {
        found = true;
      }
    }
  });

  return found;
};

const evaluatePair = (
  def: ComponentDef,
  { pair, calls }: PairCheck,
): string | undefined => {
  const [left, right] = pair;
  let leftUsed = false;
  let rightUsed = false;
  let explicitNegation = false;

  for (const call of calls) {
    const a = call.props.get(left);
    const b = call.props.get(right);
    const aActive = a !== undefined && a.kind !== "false";
    const bActive = b !== undefined && b.kind !== "false";

    if (aActive) leftUsed = true;

    if (bActive) rightUsed = true;

    if (aActive && bActive) {
      if (isNegationPair(a, b)) explicitNegation = true;
      else return undefined;
    }
  }

  if (!leftUsed || !rightUsed) return undefined;

  if (explicitNegation) {
    return "JSX で、一方の値がもう一方の否定(x と !x)になっています";
  }

  if (isDefaultPair(left, right) || isDefaultPair(right, left)) {
    return "制御用と非制御用の boolean props が並んでいて、同時には使えません";
  }

  if (hasExclusiveBranch(def.program, pair)) {
    return "コンポーネントの中でどちらか一方だけを使う分岐になっていて、JSX でも同時に渡されていません";
  }

  const rightPrefixes = collectConditionPrefixes(def.program, right);

  for (const prefix of collectConditionPrefixes(def.program, left)) {
    if (rightPrefixes.has(prefix)) {
      return `どちらも ${prefix}-* の class を切り替えていて、JSX で同時に渡されていません`;
    }
  }

  return undefined;
};

/** JSX で同時に true にならず、設計上も排他的な boolean props の組を探す。 */
export const findExclusiveBooleanProps = (
  sources: readonly SourceFile[],
): readonly ExclusiveBooleanFinding[] => {
  const defs: ComponentDef[] = [];
  const callsByComponent = new Map<string, CallSite[]>();

  for (const source of sources) {
    if (EXCLUDED_PATH.test(source.path) || !COMPONENT_PATH.test(source.path)) {
      continue;
    }

    const program: AstNode = parseSync(source.path, source.text).program;

    for (const site of collectCallSites(program)) {
      const list = callsByComponent.get(site.component) ?? [];

      list.push(site);
      callsByComponent.set(site.component, list);
    }

    const name = extractExportedComponent(program);
    const booleans = extractBooleanProps(program);

    if (name !== undefined && booleans.length >= 2) {
      defs.push({ path: source.path, name, booleans, program });
    }
  }

  const findings: ExclusiveBooleanFinding[] = [];

  for (const def of defs) {
    const calls = callsByComponent.get(def.name) ?? [];

    for (let i = 0; i < def.booleans.length; i++) {
      const left = def.booleans[i];

      if (left === undefined) continue;

      for (let j = i + 1; j < def.booleans.length; j++) {
        const right = def.booleans[j];

        if (right === undefined) continue;

        const reason = evaluatePair(def, { pair: [left, right], calls });

        if (reason !== undefined) {
          findings.push({
            path: def.path,
            component: def.name,
            pair: [left, right],
            reason,
          });
        }
      }
    }
  }

  return findings;
};
