import { dirname, join } from "node:path/posix";
import {
  parseSync,
  type ModuleExportName,
  type Statement,
  type TSType,
} from "oxc-parser";

import type { SourceFile } from "../structure/source-file";

const UI_SOURCE = "packages/ui/src/";
const UI_PACKAGE = "@analemma/ui/";
const SUFFIXES = ["", ".ts", ".tsx", "/index.ts"];

/** ほかのファイルから持ってきた名前。 */
export type Imported = {
  /** import や re-export の行き先。 */
  readonly source: string;
  /** 行き先での名前。 */
  readonly name: string;
};

/** ui の package の1つのファイルの、型の別名と import と re-export。 */
export type UiModule = {
  /** ファイルの直下で宣言した名前。 */
  readonly declared: ReadonlySet<string>;
  /** 型の別名。 */
  readonly aliases: ReadonlyMap<string, TSType>;
  /** import した名前。 */
  readonly imports: ReadonlyMap<string, Imported>;
  /** 名前を挙げて re-export した名前。 */
  readonly reexports: ReadonlyMap<string, Imported>;
  /** `export *` の行き先。 */
  readonly stars: readonly string[];
};

/** 名前を定義したファイルと、そこでの名前。 */
export type Origin = {
  /** 定義したファイル。 */
  readonly path: string;
  /** 定義したファイルでの名前。 */
  readonly name: string;
};

/** import を書いたファイルと、import の行き先。 */
export type ImportRequest = {
  /** import を書いたファイル。 */
  readonly from: string;
  /** import の行き先。 */
  readonly source: string;
};

/** たどっている名前と、たどったファイル。 */
type ExportRequest = Origin & {
  /** たどったファイル(循環を止める)。 */
  readonly seen: ReadonlySet<string>;
};

const textOf = (name: ModuleExportName): string =>
  name.type === "Literal" ? name.value : name.name;

const declaredNames = (statement: Statement): string[] => {
  const declaration =
    statement.type === "ExportNamedDeclaration"
      ? statement.declaration
      : statement;

  if (declaration?.type === "VariableDeclaration") {
    return declaration.declarations.flatMap(({ id }) =>
      id.type === "Identifier" ? [id.name] : [],
    );
  }

  if (
    declaration?.type === "FunctionDeclaration" ||
    declaration?.type === "ClassDeclaration"
  ) {
    return declaration.id === null ? [] : [declaration.id.name];
  }

  return declaration?.type === "TSTypeAliasDeclaration" ||
    declaration?.type === "TSInterfaceDeclaration"
    ? [declaration.id.name]
    : [];
};

const indexModule = (file: SourceFile): UiModule => {
  const { body } = parseSync(file.path, file.text).program;

  return {
    declared: new Set(body.flatMap((statement) => declaredNames(statement))),
    aliases: new Map(
      body.flatMap((statement) => {
        const declaration =
          statement.type === "ExportNamedDeclaration"
            ? statement.declaration
            : statement;

        return declaration?.type === "TSTypeAliasDeclaration"
          ? [[declaration.id.name, declaration.typeAnnotation] as const]
          : [];
      }),
    ),
    imports: new Map(
      body.flatMap((statement) =>
        statement.type === "ImportDeclaration"
          ? statement.specifiers.flatMap((specifier) =>
              specifier.type === "ImportSpecifier"
                ? [
                    [
                      specifier.local.name,
                      {
                        source: statement.source.value,
                        name: textOf(specifier.imported),
                      },
                    ] as const,
                  ]
                : [],
            )
          : [],
      ),
    ),
    reexports: new Map(
      body.flatMap((statement) => {
        if (
          statement.type !== "ExportNamedDeclaration" ||
          statement.source === null
        ) {
          return [];
        }

        const source = statement.source.value;

        return statement.specifiers.map(
          (specifier) =>
            [
              textOf(specifier.exported),
              { source, name: textOf(specifier.local) },
            ] as const,
        );
      }),
    ),
    stars: body.flatMap((statement) =>
      statement.type === "ExportAllDeclaration" && statement.exported === null
        ? [statement.source.value]
        : [],
    ),
  };
};

/** ui の package のファイルを、パスから引けるようにする。 */
export const indexUiModules = (
  files: readonly SourceFile[],
): ReadonlyMap<string, UiModule> =>
  new Map(
    files
      .filter((file) => file.path.startsWith(UI_SOURCE))
      .map((file) => [file.path, indexModule(file)]),
  );

/** import の行き先を、ui の package のファイルのパスにする。 */
export const resolveUiImport = (
  files: ReadonlyMap<string, unknown>,
  { from, source }: ImportRequest,
): string | undefined => {
  const stem = source.startsWith(UI_PACKAGE)
    ? `${UI_SOURCE}${source.slice(UI_PACKAGE.length)}`
    : source.startsWith(".")
      ? join(dirname(from), source)
      : undefined;

  return stem === undefined
    ? undefined
    : SUFFIXES.map((suffix) => `${stem}${suffix}`).find((path) =>
        files.has(path),
      );
};

const resolveFrom = (
  modules: ReadonlyMap<string, UiModule>,
  { name, path, seen }: ExportRequest,
): Origin | undefined => {
  const module = modules.get(path);

  if (module === undefined || seen.has(path)) {
    return undefined;
  }

  if (module.declared.has(name)) {
    return { path, name };
  }

  const visited = new Set([...seen, path]);

  const follow = (target: Imported): Origin | undefined => {
    const next = resolveUiImport(modules, {
      from: path,
      source: target.source,
    });

    return next === undefined
      ? undefined
      : resolveFrom(modules, { path: next, name: target.name, seen: visited });
  };

  const reexport = module.reexports.get(name);

  return reexport === undefined
    ? module.stars
        .map((source) => follow({ source, name }))
        .find((origin) => origin !== undefined)
    : follow(reexport);
};

/** ui の package のファイルが export した名前を、re-export をたどって、定義した所にする。 */
export const resolveExport = (
  modules: ReadonlyMap<string, UiModule>,
  exported: Origin,
): Origin | undefined => resolveFrom(modules, { ...exported, seen: new Set() });
