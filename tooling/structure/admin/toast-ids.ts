import { parseSync } from "oxc-parser";

import type { SourceFile } from "../source-file";

const ADMIN_PRODUCT_PATH = /^apps\/admin\/src\/.+\.tsx?$/v;
const EXCLUDED_PATH = /\/(?:__tests__|testing)\//v;

type AstNode = {
  /** AST ノードの種別。 */
  readonly type: string;
  /** ノードのそのほかの属性。 */
  readonly [key: string]: unknown;
};

type ToastIdPattern =
  | {
      /** 固定文字列の ID。 */
      readonly kind: "exact";
      /** ID の文字列。 */
      readonly value: string;
    }
  | {
      /** 動的な値を含むテンプレートリテラルの ID。 */
      readonly kind: "template";
      /** 先頭の固定プレフィックス。 */
      readonly prefix: string;
    };

type ToastIdEntry = {
  /** 検査したファイルのパス。 */
  readonly path: string;
  /** 抽出した Toast ID の形。 */
  readonly pattern: ToastIdPattern;
};

type ToastBindings = {
  /** `const toast = useToast()` の変数名。 */
  readonly controllerNames: Set<string>;
  /** `const { show } = useToast()` の関数名。 */
  readonly showNames: Set<string>;
  /** `const { close } = useToast()` の関数名。 */
  readonly closeNames: Set<string>;
};

/** 管理画面の Toast ID 衝突検査の結果。 */
export type ToastIdCheckResult = {
  /** 検査対象から抽出した Toast ID の件数。 */
  readonly count: number;
  /** 構文誤り・解決不能・衝突の一覧。 */
  readonly violations: readonly string[];
};

const isNode = (value: unknown): value is AstNode =>
  typeof value === "object" &&
  value !== null &&
  "type" in value &&
  typeof value.type === "string";

const toArray = (value: unknown): readonly unknown[] =>
  Array.isArray(value) ? value : [];

const identName = (value: unknown): string | undefined =>
  isNode(value) &&
  value.type === "Identifier" &&
  typeof value["name"] === "string"
    ? value["name"]
    : undefined;

const walk = (node: unknown, visit: (current: AstNode) => void): void => {
  if (Array.isArray(node)) {
    for (const item of node) walk(item, visit);

    return;
  }

  if (!isNode(node)) return;

  visit(node);

  for (const value of Object.values(node)) {
    if (typeof value === "object" && value !== null) walk(value, visit);
  }
};

const unwrap = (node: AstNode): AstNode =>
  (node.type === "TSAsExpression" ||
    node.type === "TSSatisfiesExpression" ||
    node.type === "ParenthesizedExpression") &&
  isNode(node["expression"])
    ? unwrap(node["expression"])
    : node;

const resolvePattern = (
  rawNode: AstNode,
  constInits: ReadonlyMap<string, AstNode | "ambiguous">,
): ToastIdPattern | undefined => {
  const visited = new Set<string>();
  let node = unwrap(rawNode);

  for (let name = identName(node); name !== undefined; name = identName(node)) {
    const init = visited.has(name) ? undefined : constInits.get(name);

    if (init === undefined || init === "ambiguous") return undefined;

    visited.add(name);
    node = unwrap(init);
  }

  if (node.type === "Literal" && typeof node["value"] === "string") {
    return node["value"].length > 0
      ? { kind: "exact", value: node["value"] }
      : undefined;
  }

  if (node.type !== "TemplateLiteral") return undefined;

  const firstQuasi = toArray(node["quasis"])[0];
  const value = isNode(firstQuasi) ? firstQuasi["value"] : undefined;

  const cooked =
    typeof value === "object" && value !== null && "cooked" in value
      ? value.cooked
      : undefined;

  if (typeof cooked !== "string" || cooked.length === 0) return undefined;

  return toArray(node["expressions"]).length === 0
    ? { kind: "exact", value: cooked }
    : { kind: "template", prefix: cooked };
};

const formatPattern = (pattern: ToastIdPattern): string =>
  pattern.kind === "exact"
    ? `"${pattern.value}"`
    : `\`${pattern.prefix}\${...}\``;

const patternsCollide = (a: ToastIdPattern, b: ToastIdPattern): boolean => {
  if (a.kind === "exact" && b.kind === "exact") return a.value === b.value;

  if (a.kind === "template" && b.kind === "template") {
    return (
      a.prefix === b.prefix ||
      a.prefix.startsWith(b.prefix) ||
      b.prefix.startsWith(a.prefix)
    );
  }

  return a.kind === "exact" && b.kind === "template"
    ? a.value.startsWith(b.prefix)
    : a.kind === "template" && b.kind === "exact"
      ? b.value.startsWith(a.prefix)
      : false;
};

const getIdPropertyValue = (argument: AstNode): AstNode | undefined => {
  if (argument.type !== "ObjectExpression") return undefined;

  for (const property of toArray(argument["properties"])) {
    if (
      isNode(property) &&
      property.type === "Property" &&
      property["computed"] === false &&
      identName(property["key"]) === "id" &&
      isNode(property["value"])
    ) {
      return property["value"];
    }
  }

  return undefined;
};

const collectConstInits = (
  node: AstNode,
  constInits: Map<string, AstNode | "ambiguous">,
): void => {
  if (node.type !== "VariableDeclaration" || node["kind"] !== "const") return;

  for (const decl of toArray(node["declarations"])) {
    const name =
      isNode(decl) && decl.type === "VariableDeclarator"
        ? identName(decl["id"])
        : undefined;

    if (name !== undefined && isNode(decl) && isNode(decl["init"])) {
      constInits.set(name, constInits.has(name) ? "ambiguous" : decl["init"]);
    }
  }
};

const collectToastBinding = (node: AstNode, bindings: ToastBindings): void => {
  if (
    node.type !== "VariableDeclarator" ||
    !isNode(node["init"]) ||
    node["init"].type !== "CallExpression" ||
    identName(node["init"]["callee"]) !== "useToast" ||
    !isNode(node["id"])
  ) {
    return;
  }

  const controller = identName(node["id"]);

  if (controller !== undefined) bindings.controllerNames.add(controller);

  if (node["id"].type !== "ObjectPattern") return;

  for (const prop of toArray(node["id"]["properties"])) {
    if (!isNode(prop) || prop.type !== "Property") continue;

    const key = identName(prop["key"]);
    const local = identName(prop["value"]);

    if (key === "show" && local !== undefined) bindings.showNames.add(local);

    if (key === "close" && local !== undefined) bindings.closeNames.add(local);
  }
};

const findCallIdExpression = (
  node: AstNode,
  bindings: ToastBindings,
): AstNode | undefined => {
  if (node.type !== "CallExpression" || !isNode(node["callee"])) {
    return undefined;
  }

  const firstArg = toArray(node["arguments"])[0];

  if (!isNode(firstArg)) return undefined;

  const { callee } = node;

  if (callee.type === "MemberExpression" && callee["computed"] === false) {
    const owner = identName(callee["object"]);
    const method = identName(callee["property"]);

    if (owner !== undefined && bindings.controllerNames.has(owner)) {
      if (method === "show") return getIdPropertyValue(firstArg);

      if (method === "close") return firstArg;
    }
  }

  const fnName = identName(callee);

  if (fnName !== undefined && bindings.showNames.has(fnName)) {
    return getIdPropertyValue(firstArg);
  }

  return fnName !== undefined && bindings.closeNames.has(fnName)
    ? firstArg
    : undefined;
};

const extractFromFile = (source: SourceFile) => {
  const { program, errors } = parseSync(source.path, source.text);

  if (errors.length > 0) {
    return {
      entries: [] as ToastIdEntry[],
      violations: errors.map((error) => `${source.path}: ${error.message}`),
    };
  }

  const constInits = new Map<string, AstNode | "ambiguous">();

  const bindings: ToastBindings = {
    controllerNames: new Set<string>(),
    showNames: new Set<string>(),
    closeNames: new Set<string>(),
  };

  walk(program, (node) => {
    collectConstInits(node, constInits);
    collectToastBinding(node, bindings);
  });

  const seen = new Set<string>();
  const entries: ToastIdEntry[] = [];
  const violations: string[] = [];

  walk(program, (node) => {
    const idExpression = findCallIdExpression(node, bindings);

    if (idExpression === undefined) return;

    const pattern = resolvePattern(idExpression, constInits);

    if (pattern === undefined) {
      violations.push(`${source.path}: Toast ID を静的に解決できない`);

      return;
    }

    const key =
      pattern.kind === "exact"
        ? `exact:${pattern.value}`
        : `template:${pattern.prefix}`;

    if (seen.has(key)) return;

    seen.add(key);
    entries.push({ path: source.path, pattern });
  });

  return { entries, violations };
};

/** 管理画面の製品コードから `useToast` の ID を集め、解決不能とファイル間の衝突を返す。 */
export const checkAdminToastIds = (
  sources: readonly SourceFile[],
): ToastIdCheckResult => {
  const entries: ToastIdEntry[] = [];
  const violations: string[] = [];

  for (const source of sources) {
    if (
      EXCLUDED_PATH.test(source.path) ||
      !ADMIN_PRODUCT_PATH.test(source.path) ||
      !source.text.includes("useToast")
    ) {
      continue;
    }

    const extracted = extractFromFile(source);

    entries.push(...extracted.entries);
    violations.push(...extracted.violations);
  }

  for (let i = 0; i < entries.length; i += 1) {
    const a = entries[i];

    if (a === undefined) continue;

    for (let j = i + 1; j < entries.length; j += 1) {
      const b = entries[j];

      if (
        b !== undefined &&
        a.path !== b.path &&
        patternsCollide(a.pattern, b.pattern)
      ) {
        violations.push(
          `${a.path} (${formatPattern(a.pattern)}) <-> ${b.path} (${formatPattern(b.pattern)})`,
        );
      }
    }
  }

  return { count: entries.length, violations };
};
