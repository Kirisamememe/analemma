import { Glob } from "bun";
import { describe, expect, test } from "bun:test";
import { fileURLToPath } from "node:url";
import { parseSync } from "oxc-parser";

const ADMIN_ROOT = fileURLToPath(new URL("../", import.meta.url));
const NOT_PRODUCT = /__tests__\/|^src\/testing\//v;

type AstNode = {
  /** AST ノードの種類。 */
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
      /** 動的な値を含むテンプレート文字列の ID。 */
      readonly kind: "template";
      /** 先頭の固定プレフィックス。 */
      readonly prefix: string;
    };

type ToastIdEntry = {
  /** 検査したファイルの相対パス。 */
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

type ExtractionResult = {
  /** 抽出した Toast ID の一覧。 */
  readonly entries: ToastIdEntry[];
  /** 静的に解決できなかった呼び出し。 */
  readonly unresolved: string[];
  /** 構文解析の誤り。 */
  readonly parseErrors: string[];
};

const isAstNode = (value: unknown): value is AstNode =>
  typeof value === "object" &&
  value !== null &&
  "type" in value &&
  typeof value.type === "string";

const toArray = (value: unknown): readonly unknown[] =>
  Array.isArray(value) ? value : [];

const walk = (node: unknown, visit: (current: AstNode) => void): void => {
  if (Array.isArray(node)) {
    for (const item of node) {
      walk(item, visit);
    }

    return;
  }

  if (!isAstNode(node)) {
    return;
  }

  visit(node);

  for (const value of Object.values(node)) {
    if (typeof value === "object" && value !== null) {
      walk(value, visit);
    }
  }
};

const unwrapExpression = (node: AstNode): AstNode => {
  if (
    (node.type === "TSAsExpression" ||
      node.type === "TSSatisfiesExpression" ||
      node.type === "ParenthesizedExpression") &&
    isAstNode(node["expression"])
  ) {
    return unwrapExpression(node["expression"]);
  }

  return node;
};

const resolvePattern = (
  rawNode: AstNode,
  constInits: ReadonlyMap<string, AstNode | "ambiguous">,
): ToastIdPattern | undefined => {
  const visited = new Set<string>();
  let node = unwrapExpression(rawNode);

  while (node.type === "Identifier" && typeof node["name"] === "string") {
    const { name } = node;

    if (visited.has(name)) return undefined;

    const init = constInits.get(name);

    if (init === undefined || init === "ambiguous") return undefined;

    visited.add(name);
    node = unwrapExpression(init);
  }

  if (node.type === "Literal" && typeof node["value"] === "string") {
    return node["value"].length > 0
      ? { kind: "exact", value: node["value"] }
      : undefined;
  }

  if (node.type === "TemplateLiteral") {
    const quasis = toArray(node["quasis"]);
    const expressions = toArray(node["expressions"]);
    const firstQuasi = quasis[0];

    if (!isAstNode(firstQuasi)) return undefined;

    const value = firstQuasi["value"];

    const cooked =
      typeof value === "object" && value !== null && "cooked" in value
        ? value.cooked
        : undefined;

    if (typeof cooked !== "string" || cooked.length === 0) return undefined;

    return expressions.length === 0
      ? { kind: "exact", value: cooked }
      : { kind: "template", prefix: cooked };
  }

  return undefined;
};

const formatPattern = (pattern: ToastIdPattern): string =>
  pattern.kind === "exact"
    ? `"${pattern.value}"`
    : `\`${pattern.prefix}\${...}\``;

const patternsCollide = (a: ToastIdPattern, b: ToastIdPattern): boolean => {
  if (a.kind === "exact" && b.kind === "exact") {
    return a.value === b.value;
  }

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

const findCollisions = (entries: readonly ToastIdEntry[]): string[] => {
  const collisions: string[] = [];

  for (let i = 0; i < entries.length; i += 1) {
    const a = entries[i];

    if (a === undefined) continue;

    for (let j = i + 1; j < entries.length; j += 1) {
      const b = entries[j];

      if (b === undefined || a.path === b.path) continue;

      if (patternsCollide(a.pattern, b.pattern)) {
        collisions.push(
          `${a.path} (${formatPattern(a.pattern)}) <-> ${b.path} (${formatPattern(b.pattern)})`,
        );
      }
    }
  }

  return collisions;
};

const getIdPropertyValue = (argument: AstNode): AstNode | undefined => {
  if (argument.type !== "ObjectExpression") return undefined;

  for (const property of toArray(argument["properties"])) {
    if (
      isAstNode(property) &&
      property.type === "Property" &&
      property["computed"] === false &&
      isAstNode(property["key"]) &&
      property["key"].type === "Identifier" &&
      property["key"]["name"] === "id" &&
      isAstNode(property["value"])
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

  for (const declaration of toArray(node["declarations"])) {
    if (
      isAstNode(declaration) &&
      declaration.type === "VariableDeclarator" &&
      isAstNode(declaration["id"]) &&
      declaration["id"].type === "Identifier" &&
      typeof declaration["id"]["name"] === "string" &&
      isAstNode(declaration["init"])
    ) {
      const { name } = declaration["id"];

      constInits.set(
        name,
        constInits.has(name) ? "ambiguous" : declaration["init"],
      );
    }
  }
};

const collectDestructuredToastBinding = (
  pattern: AstNode,
  bindings: ToastBindings,
): void => {
  for (const property of toArray(pattern["properties"])) {
    if (
      !isAstNode(property) ||
      property.type !== "Property" ||
      !isAstNode(property["key"]) ||
      property["key"].type !== "Identifier" ||
      !isAstNode(property["value"]) ||
      property["value"].type !== "Identifier" ||
      typeof property["value"]["name"] !== "string"
    ) {
      continue;
    }

    if (property["key"]["name"] === "show") {
      bindings.showNames.add(property["value"]["name"]);
    }

    if (property["key"]["name"] === "close") {
      bindings.closeNames.add(property["value"]["name"]);
    }
  }
};

const collectToastBinding = (node: AstNode, bindings: ToastBindings): void => {
  if (
    node.type !== "VariableDeclarator" ||
    !isAstNode(node["init"]) ||
    node["init"].type !== "CallExpression" ||
    !isAstNode(node["init"]["callee"]) ||
    node["init"]["callee"].type !== "Identifier" ||
    node["init"]["callee"]["name"] !== "useToast" ||
    !isAstNode(node["id"])
  ) {
    return;
  }

  if (
    node["id"].type === "Identifier" &&
    typeof node["id"]["name"] === "string"
  ) {
    bindings.controllerNames.add(node["id"]["name"]);
  }

  if (node["id"].type === "ObjectPattern") {
    collectDestructuredToastBinding(node["id"], bindings);
  }
};

const findCallIdExpression = (
  node: AstNode,
  bindings: ToastBindings,
): AstNode | undefined => {
  if (node.type !== "CallExpression" || !isAstNode(node["callee"])) {
    return undefined;
  }

  const firstArg = toArray(node["arguments"])[0];

  if (!isAstNode(firstArg)) return undefined;

  const { callee } = node;

  if (
    callee.type === "MemberExpression" &&
    callee["computed"] === false &&
    isAstNode(callee["object"]) &&
    callee["object"].type === "Identifier" &&
    typeof callee["object"]["name"] === "string" &&
    bindings.controllerNames.has(callee["object"]["name"]) &&
    isAstNode(callee["property"]) &&
    callee["property"].type === "Identifier"
  ) {
    if (callee["property"]["name"] === "show") {
      return getIdPropertyValue(firstArg);
    }

    if (callee["property"]["name"] === "close") {
      return firstArg;
    }
  }

  if (callee.type === "Identifier" && typeof callee["name"] === "string") {
    if (bindings.showNames.has(callee["name"])) {
      return getIdPropertyValue(firstArg);
    }

    if (bindings.closeNames.has(callee["name"])) {
      return firstArg;
    }
  }

  return undefined;
};

const extractToastIds = (path: string, source: string): ExtractionResult => {
  const { program, errors } = parseSync(path, source);

  if (errors.length > 0) {
    return {
      entries: [],
      unresolved: [],
      parseErrors: errors.map(({ message }) => `${path}: ${message}`),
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
  const unresolved: string[] = [];

  walk(program, (node) => {
    const idExpression = findCallIdExpression(node, bindings);

    if (idExpression === undefined) return;

    const pattern = resolvePattern(idExpression, constInits);

    if (pattern === undefined) {
      unresolved.push(`${path}: Toast ID を静的に解決できない`);

      return;
    }

    const key =
      pattern.kind === "exact"
        ? `exact:${pattern.value}`
        : `template:${pattern.prefix}`;

    if (seen.has(key)) return;

    seen.add(key);
    entries.push({ path, pattern });
  });

  return { entries, unresolved, parseErrors: [] };
};

describe("Toast ID の一意性", () => {
  test("管理画面全体で、別のファイル同士の Toast ID とプレフィックスが衝突しない", async () => {
    const found = await Array.fromAsync(
      new Glob("src/**/*.{ts,tsx}").scan({ cwd: ADMIN_ROOT }),
    );

    const paths = found.filter((path) => !NOT_PRODUCT.test(path));

    const results = await Promise.all(
      paths.map(async (path) => {
        const source = await Bun.file(`${ADMIN_ROOT}${path}`).text();

        return source.includes("useToast")
          ? extractToastIds(path, source)
          : { entries: [], unresolved: [], parseErrors: [] };
      }),
    );

    const parseErrors = results.flatMap((result) => result.parseErrors);
    const unresolved = results.flatMap((result) => result.unresolved);
    const entries = results.flatMap((result) => result.entries);

    expect(parseErrors).toEqual([]);
    expect(unresolved).toEqual([]);
    expect(entries.length).toBeGreaterThanOrEqual(20);
    expect(findCollisions(entries)).toEqual([]);
  });

  test("衝突判定は、同じ固定 ID・同じプレフィックス・包含関係にあるプレフィックスと固定 ID を検出する", () => {
    expect(
      findCollisions([
        { path: "a.ts", pattern: { kind: "exact", value: "login" } },
        { path: "b.ts", pattern: { kind: "exact", value: "login" } },
      ]),
    ).toHaveLength(1);

    expect(
      findCollisions([
        { path: "a.ts", pattern: { kind: "template", prefix: "image:" } },
        { path: "b.ts", pattern: { kind: "template", prefix: "image:edit:" } },
      ]),
    ).toHaveLength(1);

    expect(
      findCollisions([
        { path: "a.ts", pattern: { kind: "template", prefix: "image-" } },
        { path: "b.ts", pattern: { kind: "exact", value: "image-delete" } },
      ]),
    ).toHaveLength(1);

    expect(
      findCollisions([
        { path: "a.ts", pattern: { kind: "exact", value: "log-out" } },
        { path: "b.ts", pattern: { kind: "exact", value: "log-out-all" } },
      ]),
    ).toEqual([]);
  });
});
