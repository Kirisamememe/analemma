import { readFileSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseSync } from "oxc-parser";

import { bindingOf, propertyKey } from "./bindings.mjs";

const UI_PREFIX = "@analemma/ui/";

const UI_SOURCE = fileURLToPath(
  new URL("../../../../packages/ui/src/", import.meta.url),
);

const SUFFIXES = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"];
const MAX_DEPTH = 8; // import と re-export をたどる深さ(循環で止まるように)
const CLASS_OPTION = /^class(?:Name)?$/v;
const CALLABLE = "callable";
const SLOTS = "slots";

const programs = new Map();

/** tv(...) の呼び出しか。 */
export const isTvCall = (node) =>
  node.type === "CallExpression" &&
  node.callee.type === "Identifier" &&
  node.callee.name === "tv";

const fileAt = (path) =>
  SUFFIXES.map((suffix) => `${path}${suffix}`).find(
    (candidate) =>
      statSync(candidate, { throwIfNoEntry: false })?.isFile() === true,
  );

const resolveModule = (specifier, importer) => {
  if (specifier.startsWith(UI_PREFIX)) {
    return fileAt(resolve(UI_SOURCE, specifier.slice(UI_PREFIX.length)));
  }

  return specifier.startsWith(".")
    ? fileAt(resolve(dirname(importer), specifier))
    : undefined;
};

const programOf = (file) => {
  const { mtimeMs } = statSync(file);

  if (programs.get(file)?.mtimeMs !== mtimeMs) {
    const { program } = parseSync(file, readFileSync(file, "utf8"));

    programs.set(file, { mtimeMs, program });
  }

  return programs.get(file).program;
}; // 同じモジュールを、ファイルごとに読み直さない

const nameOf = (node) => (node.type === "Identifier" ? node.name : node.value);

const bindsName = (pattern, name) =>
  pattern.type === "Identifier"
    ? pattern.name === name
    : pattern.type === "ObjectPattern" &&
      pattern.properties.some(
        (property) =>
          property.type === "Property" &&
          property.value.type === "Identifier" &&
          property.value.name === name,
      );

const declaratorOf = (program, name) =>
  program.body
    .flatMap((statement) => {
      const declaration =
        statement.type === "ExportNamedDeclaration"
          ? statement.declaration
          : statement;

      return declaration?.type === "VariableDeclaration" &&
        declaration.kind === "const"
        ? declaration.declarations
        : [];
    })
    .find(({ id }) => bindsName(id, name));

const hasNoClassOption = (argument) =>
  argument.type === "ObjectExpression" &&
  argument.properties.every((property) => {
    const key = propertyKey(property);

    return key !== undefined && !CLASS_OPTION.test(key);
  });

const tvKindInModule = ({ file, name }, depth) => {
  if (depth > MAX_DEPTH) {
    return undefined;
  }

  const program = programOf(file);
  const declarator = declaratorOf(program, name);

  if (declarator !== undefined) {
    const { id, init } = declarator;

    if (init === null) {
      return undefined;
    }

    if (id.type === "Identifier" && isTvCall(init)) {
      return CALLABLE;
    }

    const creates =
      init.type === "CallExpression" &&
      init.arguments.every(hasNoClassOption) &&
      (isTvCall(init.callee) ||
        (init.callee.type === "Identifier" &&
          tvKindInModule({ file, name: init.callee.name }, depth + 1) ===
            CALLABLE));

    if (!creates) {
      return undefined;
    }

    return id.type === "Identifier" ? SLOTS : CALLABLE;
  } // slots は、作るときに class を足していないものだけ

  for (const statement of program.body) {
    if (statement.type === "ImportDeclaration") {
      const specifier = statement.specifiers.find(
        ({ local }) => local.name === name,
      );

      if (specifier !== undefined) {
        return specifier.type === "ImportSpecifier"
          ? exportedTvKind(
              {
                file: resolveModule(statement.source.value, file),
                name: nameOf(specifier.imported),
              },
              depth + 1,
            )
          : undefined;
      }
    }
  }

  return undefined;
}; // tv で作った関数(slots の関数を含む)か、slots か

const exportedTvKind = ({ file, name }, depth) => {
  if (file === undefined || depth > MAX_DEPTH) {
    return undefined;
  }

  for (const statement of programOf(file).body) {
    if (statement.type !== "ExportNamedDeclaration") {
      continue;
    }

    if (statement.declaration !== null) {
      if (
        statement.declaration.type === "VariableDeclaration" &&
        statement.declaration.declarations.some(({ id }) => bindsName(id, name))
      ) {
        return tvKindInModule({ file, name }, depth);
      }

      continue;
    }

    const specifier = statement.specifiers.find(
      ({ exported }) => nameOf(exported) === name,
    );

    if (specifier !== undefined) {
      const local = nameOf(specifier.local);

      return statement.source === null
        ? tvKindInModule({ file, name: local }, depth)
        : exportedTvKind(
            { file: resolveModule(statement.source.value, file), name: local },
            depth + 1,
          );
    }
  }

  return undefined;
};

const importedTvKind = ({ node, parent }, importer) =>
  node.type === "ImportSpecifier"
    ? exportedTvKind(
        {
          file: resolveModule(parent.source.value, importer),
          name: nameOf(node.imported),
        },
        0,
      )
    : undefined; // 定義のファイルを読んで確かめる

/** tv で作った関数か(import したものは、slots の関数を含む)。 */
export const isTvFunction = (identifier, context) => {
  const definition = bindingOf(identifier, context)?.definition;

  if (definition?.type === "ImportBinding") {
    return importedTvKind(definition, context.filename) === CALLABLE;
  }

  return (
    definition?.type === "Variable" &&
    definition.parent.kind === "const" &&
    definition.node.id.type === "Identifier" &&
    definition.node.init !== null &&
    isTvCall(definition.node.init)
  );
};

/** import した、tv で作った関数を呼んで取り出した slots か。 */
export const isImportedSlots = (identifier, context) => {
  const definition = bindingOf(identifier, context)?.definition;

  return (
    definition?.type === "ImportBinding" &&
    importedTvKind(definition, context.filename) === SLOTS
  );
};
