import {
  parseSync,
  Visitor,
  type JSXAttributeItem,
  type JSXOpeningElement,
  type Program,
} from "oxc-parser";

import type { SourceFile } from "../structure/source-file";
import type { ComponentVocabulary } from "./components";
import type { VocabularyEntry, VocabularyUsage } from "./report";
import { collectStringLiterals, type StringLiteral } from "./string-literals";
import { resolveExport, resolveUiImport, type UiModule } from "./ui-modules";

/** ui の部品と、ui の package のファイル。 */
export type UiComponents = {
  /** ui の部品。 */
  readonly components: readonly ComponentVocabulary[];
  /** ui の package のファイル。 */
  readonly modules: ReadonlyMap<string, UiModule>;
};

/** 部品の props の1つの値。 */
export type VariantValue = {
  /** 部品の名前。 */
  readonly component: string;
  /** props の名前。 */
  readonly prop: string;
  /** props の値。 */
  readonly value: string;
};

/** 構文木にしたファイル。 */
type ParsedFile = {
  /** ファイルのパス。 */
  readonly path: string;
  /** ファイルの構文木。 */
  readonly program: Program;
};

/** 部品を、定義したファイルと名前から引く表と、ui の package のファイル。 */
type Lookup = {
  /** 定義したファイルごとの、名前から引く部品。 */
  readonly index: ReadonlyMap<string, ReadonlyMap<string, ComponentVocabulary>>;
  /** ui の package のファイル。 */
  readonly modules: ReadonlyMap<string, UiModule>;
};

/** 1つのファイルの、部品の名前と文字列。 */
type FileContext = {
  /** ファイルのパス。 */
  readonly path: string;
  /** ファイルの中の名前から引く部品。 */
  readonly components: ReadonlyMap<string, ComponentVocabulary>;
  /** ファイルの中の文字列。 */
  readonly literals: readonly StringLiteral[];
};

/** 部品の props の1つに渡せる値と、ファイルの中の文字列。 */
type AttributeContext = {
  /** props に渡せる値。 */
  readonly allowed: readonly string[];
  /** ファイルの中の文字列。 */
  readonly literals: readonly StringLiteral[];
};

/** 部品の props の値を、語彙の名前(`Button size="sm"` の形)にする。 */
export const variantName = ({ component, prop, value }: VariantValue): string =>
  `${component} ${prop}="${value}"`;

/** 部品の props の値のうち、省いたときの値を除いたものを、語彙にする。 */
export const variantEntries = (
  components: readonly ComponentVocabulary[],
): VocabularyEntry[] =>
  components.flatMap(({ name, props, defaults }) =>
    [...props].flatMap(([prop, values]) =>
      values
        .filter((value) => defaults.get(prop) !== value)
        .map((value) => ({
          kind: "variant" as const,
          name: variantName({ component: name, prop, value }),
        })),
    ),
  );

const localComponents = (
  { path, program }: ParsedFile,
  { index, modules }: Lookup,
): ReadonlyMap<string, ComponentVocabulary> => {
  const imported = program.body.flatMap((statement) => {
    if (statement.type !== "ImportDeclaration") {
      return [];
    }

    const target = resolveUiImport(modules, {
      from: path,
      source: statement.source.value,
    });

    return statement.specifiers.flatMap((specifier) => {
      const origin =
        target === undefined || specifier.type !== "ImportSpecifier"
          ? undefined
          : resolveExport(modules, {
              path: target,
              name:
                specifier.imported.type === "Literal"
                  ? specifier.imported.value
                  : specifier.imported.name,
            });

      const component =
        origin === undefined
          ? undefined
          : index.get(origin.path)?.get(origin.name);

      return component === undefined
        ? []
        : [[specifier.local.name, component] as const];
    });
  });

  return new Map([...(index.get(path) ?? []), ...imported]);
};

const attributeValues = (
  attribute: JSXAttributeItem,
  { allowed, literals }: AttributeContext,
): readonly string[] => {
  if (attribute.type !== "JSXAttribute") {
    return [];
  }

  const { value } = attribute;

  if (value?.type === "Literal") {
    return allowed.includes(value.value) ? [value.value] : [];
  }

  if (value?.type !== "JSXExpressionContainer") {
    return [];
  }

  const matching = literals.filter((literal) =>
    allowed.includes(literal.value),
  );

  const inside = matching.filter(
    (literal) => literal.start >= value.start && literal.end <= value.end,
  );

  return [
    ...new Set(
      (inside.length > 0 ? inside : matching).map(({ value: text }) => text),
    ),
  ];
};

const elementUsages = (
  element: JSXOpeningElement,
  { components, literals, path }: FileContext,
): VocabularyUsage[] => {
  const component =
    element.name.type === "JSXIdentifier"
      ? components.get(element.name.name)
      : undefined;

  if (component === undefined) {
    return [];
  }

  return element.attributes.flatMap((attribute) => {
    const prop =
      attribute.type === "JSXAttribute" &&
      attribute.name.type === "JSXIdentifier"
        ? attribute.name.name
        : undefined;

    const allowed = prop === undefined ? undefined : component.props.get(prop);

    return prop === undefined || allowed === undefined
      ? []
      : attributeValues(attribute, { allowed, literals }).map((value) => ({
          kind: "variant" as const,
          name: variantName({ component: component.name, prop, value }),
          path,
        }));
  });
};

/** ソースの中で、ui の部品に渡した props の値を集める。 */
export const collectVariantUsages = (
  files: readonly SourceFile[],
  { components, modules }: UiComponents,
): VocabularyUsage[] => {
  const index = new Map<string, Map<string, ComponentVocabulary>>();

  for (const component of components) {
    const byName =
      index.get(component.path) ?? new Map<string, ComponentVocabulary>();

    index.set(component.path, byName.set(component.name, component));
  }

  return files.flatMap((file) => {
    const { program } = parseSync(file.path, file.text);

    const local = localComponents(
      { path: file.path, program },
      { index, modules },
    );

    if (local.size === 0) {
      return [];
    }

    const elements: JSXOpeningElement[] = [];

    new Visitor({
      JSXOpeningElement: (element) => {
        elements.push(element);
      },
    }).visit(program);

    const context = {
      path: file.path,
      components: local,
      literals: collectStringLiterals(program),
    };

    return elements.flatMap((element) => elementUsages(element, context));
  });
};
