import {
  parseSync,
  type BindingProperty,
  type BindingRestElement,
  type PropertyKey,
  type TSSignature,
  type TSType,
  type TSTypeReference,
  type VariableDeclarator,
} from "oxc-parser";

import type { SourceFile } from "../structure/source-file";
import { resolveExport, resolveUiImport, type UiModule } from "./ui-modules";

const COMPONENT_NAME = /^[A-Z]/v;

/** ui の部品が、決まった文字列から選ばせる props。 */
export type ComponentVocabulary = {
  /** 部品の名前。 */
  readonly name: string;
  /** 部品を定義したファイル。 */
  readonly path: string;
  /** props ごとの、選べる文字列。 */
  readonly props: ReadonlyMap<string, readonly string[]>;
  /** props ごとの、省いたときの値。 */
  readonly defaults: ReadonlyMap<string, string>;
};

/** 型を読み解いている場所。 */
type Scope = {
  /** 型を書いたファイル。 */
  readonly path: string;
  /** ui の package の全ファイル。 */
  readonly modules: ReadonlyMap<string, UiModule>;
  /** たどった別名(循環を止める)。 */
  readonly seen: ReadonlySet<string>;
};

/** 決まった文字列から選ばせる props の1つ。 */
type LiteralProp = {
  /** props の名前。 */
  readonly key: string;
  /** 選べる文字列。 */
  readonly values: readonly string[];
  /** 省けるか。 */
  readonly optional: boolean;
  /** 判別共用体のうち、省ける側の唯一の値(省いたときの値)か。 */
  readonly implicit: boolean;
};

/** 読み解いた型と、その型を書いた場所。 */
type Resolved = {
  /** 型。 */
  readonly type: TSType;
  /** 型を書いた場所。 */
  readonly scope: Scope;
};

// ----------------------------------------
// props の型を読み解く
// ----------------------------------------

const nameOf = (key: PropertyKey): string | undefined =>
  key.type === "Identifier"
    ? key.name
    : key.type === "Literal" && typeof key.value === "string"
      ? key.value
      : undefined;

const resolveReference = (
  reference: TSTypeReference,
  scope: Scope,
): Resolved | undefined => {
  if (reference.typeName.type !== "Identifier") {
    return undefined;
  }

  const { name } = reference.typeName;
  const key = `${scope.path}#${name}`;
  const module = scope.modules.get(scope.path);

  if (scope.seen.has(key) || module === undefined) {
    return undefined;
  }

  const seen = new Set([...scope.seen, key]);
  const local = module.aliases.get(name);

  if (local !== undefined) {
    return { type: local, scope: { ...scope, seen } };
  }

  const imported = module.imports.get(name);

  const target =
    imported === undefined
      ? undefined
      : resolveUiImport(scope.modules, {
          from: scope.path,
          source: imported.source,
        });

  const origin =
    imported === undefined || target === undefined
      ? undefined
      : resolveExport(scope.modules, { path: target, name: imported.name });

  const type =
    origin === undefined
      ? undefined
      : scope.modules.get(origin.path)?.aliases.get(origin.name);

  return origin === undefined || type === undefined
    ? undefined
    : { type, scope: { ...scope, path: origin.path, seen } };
};

const literalsOf = (
  type: TSType,
  scope: Scope,
): readonly string[] | undefined => {
  if (type.type === "TSLiteralType") {
    return type.literal.type === "Literal" &&
      typeof type.literal.value === "string"
      ? [type.literal.value]
      : undefined;
  }

  if (type.type === "TSUndefinedKeyword") {
    return [];
  }

  if (type.type === "TSUnionType") {
    const parts = type.types.map((part) => literalsOf(part, scope));

    return parts.every((part) => part !== undefined) ? parts.flat() : undefined;
  }

  const resolved =
    type.type === "TSTypeReference" ? resolveReference(type, scope) : undefined;

  return resolved === undefined
    ? undefined
    : literalsOf(resolved.type, resolved.scope);
};

const memberProps = (member: TSSignature, scope: Scope): LiteralProp[] => {
  if (member.type !== "TSPropertySignature" || member.typeAnnotation === null) {
    return [];
  }

  const key = nameOf(member.key);
  const values = literalsOf(member.typeAnnotation.typeAnnotation, scope);

  return key === undefined || values === undefined || values.length === 0
    ? []
    : [{ key, values, optional: member.optional, implicit: false }];
};

const literalProps = (type: TSType, scope: Scope): LiteralProp[] => {
  if (type.type === "TSTypeLiteral") {
    return type.members.flatMap((member) => memberProps(member, scope));
  }

  if (type.type === "TSIntersectionType") {
    return type.types.flatMap((part) => literalProps(part, scope));
  }

  if (type.type === "TSUnionType") {
    return type.types.flatMap((part) =>
      literalProps(part, scope).map(
        ({ implicit, key, optional, values }): LiteralProp => ({
          key,
          values,
          optional,
          implicit: implicit || (optional && values.length === 1),
        }),
      ),
    );
  }

  const resolved =
    type.type === "TSTypeReference" ? resolveReference(type, scope) : undefined;

  return resolved === undefined
    ? []
    : literalProps(resolved.type, resolved.scope);
};

// ----------------------------------------
// 部品を集める
// ----------------------------------------

const defaultOf = (
  property: BindingProperty | BindingRestElement,
): readonly [string, string][] => {
  if (
    property.type !== "Property" ||
    property.value.type !== "AssignmentPattern" ||
    property.value.right.type !== "Literal" ||
    typeof property.value.right.value !== "string"
  ) {
    return [];
  }

  const key = nameOf(property.key);

  return key === undefined ? [] : [[key, property.value.right.value]];
};

const describeComponent = (
  declarator: VariableDeclarator,
  scope: Scope,
): ComponentVocabulary[] => {
  const { id, init } = declarator;

  if (
    id.type !== "Identifier" ||
    !COMPONENT_NAME.test(id.name) ||
    init?.type !== "ArrowFunctionExpression"
  ) {
    return [];
  }

  const [parameter] = init.params;

  const annotation =
    parameter?.type === "ObjectPattern" || parameter?.type === "Identifier"
      ? parameter.typeAnnotation?.typeAnnotation
      : undefined;

  if (annotation === undefined) {
    return [];
  }

  const literals = literalProps(annotation, scope);
  const props = new Map<string, readonly string[]>();

  for (const { key, values } of literals) {
    props.set(key, [...new Set([...(props.get(key) ?? []), ...values])]);
  }

  return [
    {
      name: id.name,
      path: scope.path,
      props,
      defaults: new Map([
        ...literals.flatMap(({ implicit, key, values }) =>
          implicit ? values.map((value) => [key, value] as const) : [],
        ),
        ...(parameter?.type === "ObjectPattern"
          ? parameter.properties.flatMap((property) => defaultOf(property))
          : []),
      ]),
    },
  ];
};

/** ui の package の部品と、決まった文字列から選ばせる props を集める。 */
export const collectComponents = (
  files: readonly SourceFile[],
  modules: ReadonlyMap<string, UiModule>,
): ComponentVocabulary[] =>
  files
    .filter((file) => modules.has(file.path) && file.path.endsWith(".tsx"))
    .flatMap((file) =>
      parseSync(file.path, file.text).program.body.flatMap((statement) =>
        statement.type === "ExportNamedDeclaration" &&
        statement.declaration?.type === "VariableDeclaration"
          ? statement.declaration.declarations.flatMap((declarator) =>
              describeComponent(declarator, {
                path: file.path,
                modules,
                seen: new Set(),
              }),
            )
          : [],
      ),
    )
    .filter((component) => component.props.size > 0);
