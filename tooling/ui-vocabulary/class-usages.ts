import { __unstable__loadDesignSystem, compile } from "@tailwindcss/node";
import { parseSync } from "oxc-parser";

import type { SourceFile } from "../structure/source-file";
import type { VocabularyEntry, VocabularyUsage } from "./report";
import type { SourceTree } from "./source-tree";
import { collectStringLiterals } from "./string-literals";

const UI_CSS = "packages/ui/src/app.css";
const UTILITY = /^@utility\s+([^\s\{]+)/gmv;
const VARIABLE = /var\(\s*(--[\w\-]+)/gv;
const REFERENCE = /--[\w\-]+/gv;
const SPACE = /\s+/v;
const THEME_LAYER = "@layer theme {";
const BREAKPOINT_VARIANTS = new Set(["min", "max"]);
const CONTAINER_VARIANTS = new Set(["@", "@min", "@max"]);

type DesignSystem = Awaited<ReturnType<typeof __unstable__loadDesignSystem>>;
type Candidate = ReturnType<DesignSystem["parseCandidate"]>[number];
type Variant = Candidate["variants"][number];

/** ui の CSS の utility と token と、それを使ったファイル。 */
export type ClassVocabulary = {
  /** ui の CSS が用意した utility と token。 */
  readonly entries: readonly VocabularyEntry[];
  /** utility と token を使ったファイル。 */
  readonly usages: readonly VocabularyUsage[];
};

/** class の候補1つが使う、utility と token。 */
type CandidateUse = {
  /** 使う utility。 */
  readonly utilities: readonly string[];
  /** 使う token。 */
  readonly tokens: readonly string[];
};

/** 1つのファイルが使う utility と token。 */
type FileUse = {
  /** ファイルのパス。 */
  readonly path: string;
  /** 使う utility。 */
  readonly utilities: readonly string[];
  /** 使う token(token が参照する token は含まない)。 */
  readonly tokens: readonly string[];
};

/** 1つのファイルの中の、class の候補と、`var()` で読む CSS 変数。 */
type FileStrings = {
  /** ファイルのパス。 */
  readonly path: string;
  /** 文字列を空白で区切った、class の候補。 */
  readonly candidates: readonly string[];
  /** 文字列の中の `var()` で読む CSS 変数。 */
  readonly variables: readonly string[];
};

/** class の候補と、ui の CSS の utility。 */
type CandidateRequest = {
  /** class の候補。 */
  readonly candidates: readonly string[];
  /** ui の CSS の utility。 */
  readonly utilities: readonly string[];
};

// ----------------------------------------
// CSS と文字列から読む
// ----------------------------------------

const variablesIn = (css: string): string[] =>
  [...css.matchAll(VARIABLE)].flatMap((match) => match.slice(1, 2));

const variantTokens = (variant: Variant): string[] => {
  switch (variant.kind) {
    case "static":
      return [`--breakpoint-${variant.root}`];
    case "functional": {
      const value = variant.value?.kind === "named" ? variant.value.value : "";

      if (BREAKPOINT_VARIANTS.has(variant.root)) {
        return [`--breakpoint-${value}`];
      }

      return CONTAINER_VARIANTS.has(variant.root)
        ? [`--container-${value}`]
        : [];
    }
    case "compound":
      return variantTokens(variant.variant);
    case "arbitrary":
      return [];
  }
};

const withoutThemeLayer = (css: string): string => {
  const start = css.indexOf(THEME_LAYER);

  if (start === -1) {
    return css;
  }

  let depth = 0;

  for (
    let index = start + THEME_LAYER.length - 1;
    index < css.length;
    index++
  ) {
    depth += css[index] === "{" ? 1 : css[index] === "}" ? -1 : 0;

    if (depth === 0) {
      return css.slice(0, start) + css.slice(index + 1);
    }
  }

  return css.slice(0, start);
};

const closeOver = (
  tokens: Iterable<string>,
  references: ReadonlyMap<string, readonly string[]>,
): Set<string> => {
  const found = new Set<string>();
  const pending = [...tokens];

  for (let token = pending.pop(); token !== undefined; token = pending.pop()) {
    if (references.has(token) && !found.has(token)) {
      found.add(token);
      pending.push(...(references.get(token) ?? []));
    }
  }

  return found;
};

const stringsIn = (file: SourceFile): FileStrings => {
  const literals = collectStringLiterals(
    parseSync(file.path, file.text).program,
  );

  return {
    path: file.path,
    candidates: [
      ...new Set(
        literals.flatMap(({ value }) =>
          value.split(SPACE).filter((part) => part !== ""),
        ),
      ),
    ],
    variables: literals.flatMap(({ value }) => variablesIn(value)),
  };
};

const describeCandidates = (
  design: DesignSystem,
  { candidates, utilities }: CandidateRequest,
): ReadonlyMap<string, CandidateUse> => {
  const css = design.candidatesToCss([...candidates]);

  return new Map(
    candidates.flatMap((candidate, index) => {
      const output = css[index];

      if (output === null || output === undefined) {
        return [];
      }

      const parsed = design.parseCandidate(candidate);

      const names = parsed.flatMap((entry) =>
        entry.kind === "arbitrary"
          ? []
          : [entry.root, `${entry.root}-*`].filter((name) =>
              utilities.includes(name),
            ),
      );

      return [
        [
          candidate,
          {
            utilities: [...new Set(names)],
            tokens: [
              ...variablesIn(output),
              ...parsed.flatMap((entry) =>
                entry.variants.flatMap((variant) => variantTokens(variant)),
              ),
            ],
          },
        ] as const,
      ];
    }),
  );
};

// ----------------------------------------
// 語彙と使った所を集める
// ----------------------------------------

/** ui の CSS の utility と token を、使ったファイルと合わせて集める。 */
export const collectClassVocabulary = async (
  { css, files }: SourceTree,
  base: string,
): Promise<ClassVocabulary> => {
  const design = await __unstable__loadDesignSystem(css, { base });
  const theme = new Map(design.theme.entries());

  const utilities = [...css.matchAll(UTILITY)].flatMap((match) =>
    match.slice(1, 2),
  );

  const references = new Map(
    [...theme].map(([token, { value }]) => [
      token,
      [...value.matchAll(REFERENCE)]
        .map(([reference]) => reference)
        .filter((reference) => reference !== token && theme.has(reference)),
    ]),
  );

  const perFile = files.map((file) => stringsIn(file));

  const uses = describeCandidates(design, {
    candidates: [...new Set(perFile.flatMap(({ candidates }) => candidates))],
    utilities,
  });

  const baseCss = withoutThemeLayer(
    (await compile(css, { base, onDependency: () => undefined })).build([]),
  );

  const fileUses: readonly FileUse[] = [
    ...perFile.map(({ path, candidates, variables }) => ({
      path,
      utilities: candidates.flatMap(
        (candidate) => uses.get(candidate)?.utilities ?? [],
      ),
      tokens: variables.concat(
        candidates.flatMap((candidate) => uses.get(candidate)?.tokens ?? []),
      ),
    })),
    { path: UI_CSS, utilities: [], tokens: variablesIn(baseCss) },
  ];

  return {
    entries: [
      ...utilities.map((name) => ({ kind: "utility" as const, name })),
      ...[...theme.keys()].map((name) => ({ kind: "token" as const, name })),
    ],
    usages: [
      ...fileUses.flatMap(({ path, utilities: used }) =>
        [...new Set(used)].map((name) => ({
          kind: "utility" as const,
          name,
          path,
        })),
      ),
      ...fileUses.flatMap(({ path, tokens }) =>
        [...closeOver(tokens, references)].map((name) => ({
          kind: "token" as const,
          name,
          path,
        })),
      ),
    ],
  };
};
