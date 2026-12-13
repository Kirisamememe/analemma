import { readFileSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseSync } from "oxc-parser";

import { bindingOf } from "./bindings.mjs";

const UI_PREFIX = "@analemma/ui/";

const UI_SOURCE = fileURLToPath(
  new URL("../../../../packages/ui/src/", import.meta.url),
);

const UI_CLASS_MODULE = /\/packages\/ui\/src\/(?:merge|tv)\.ts$/v; // tv と merge を作るモジュール
const SUFFIXES = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"];

const programs = new Map();

const fileAt = (path) =>
  SUFFIXES.map((suffix) => `${path}${suffix}`).find(
    (candidate) =>
      statSync(candidate, { throwIfNoEntry: false })?.isFile() === true,
  );

/** import の指定子が指すファイル(`@analemma/ui/` と相対の指定子だけ)。 */
export const resolveModule = (specifier, importer) => {
  if (specifier.startsWith(UI_PREFIX)) {
    return fileAt(resolve(UI_SOURCE, specifier.slice(UI_PREFIX.length)));
  }

  return specifier.startsWith(".")
    ? fileAt(resolve(dirname(importer), specifier))
    : undefined;
};

/** ファイルを読んで解析した AST(変わっていなければ前の結果)。 */
export const programOf = (file) => {
  const { mtimeMs } = statSync(file);

  if (programs.get(file)?.mtimeMs !== mtimeMs) {
    const { program } = parseSync(file, readFileSync(file, "utf8"));

    programs.set(file, { mtimeMs, program });
  }

  return programs.get(file).program;
};

/** import と export の名前(文字列の名前を含む)。 */
export const nameOf = (node) =>
  node.type === "Identifier" ? node.name : node.value;

/** `@analemma/ui` の tv か merge を、元の名前のまま import した指定か。 */
export const isUiClassImport = ({ specifier, declaration, file }) =>
  specifier.type === "ImportSpecifier" &&
  nameOf(specifier.imported) === specifier.local.name &&
  UI_CLASS_MODULE.test(resolveModule(declaration.source.value, file) ?? "");

/** 識別子が、`@analemma/ui` から元の名前のまま import した tv か merge を指すか。 */
export const isUiClassFunction = (identifier, context) => {
  const definition = bindingOf(identifier, context)?.definition;

  return (
    definition?.type === "ImportBinding" &&
    isUiClassImport({
      specifier: definition.node,
      declaration: definition.parent,
      file: context.filename,
    })
  );
};
