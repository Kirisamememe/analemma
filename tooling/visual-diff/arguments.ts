import { parseArgs } from "node:util";

/** 画面差分を比べる対象の配色。 */
export type ThemeName = "light" | "dark";

/** 画面差分を比べるブラウザ。 */
export type BrowserName = "chromium" | "webkit";

/** 解釈した画面差分の引数。 */
export type VisualDiffArguments = {
  /** 結果の種別。 */
  readonly _tag: "Valid";
  /** 比べる元の ref またはコミット。 */
  readonly base: string;
  /** 比べる先の ref またはコミット。 */
  readonly head: string | undefined;
  /** story の ID や title を絞る正規表現。 */
  readonly filter: RegExp | undefined;
  /** 撮影する幅の一覧。 */
  readonly viewports: readonly number[];
  /** 撮影する配色の一覧。 */
  readonly themes: readonly ThemeName[];
  /** 撮影に使うブラウザの一覧。 */
  readonly browsers: readonly BrowserName[];
  /** 並列に開くページ数。 */
  readonly concurrency: number;
  /** pixelmatch の色のしきい値。 */
  readonly threshold: number;
  /** Storybook のビルドキャッシュを使わないか。 */
  readonly noCache: boolean;
};

/** 引数解釈の結果。 */
export type ParsedVisualDiffArguments =
  | VisualDiffArguments
  | {
      /** 結果の種別。 */
      readonly _tag: "Invalid";
      /** 引数の誤りの説明。 */
      readonly problem: string;
    };

const THEMES: readonly ThemeName[] = ["light", "dark"];
const BROWSERS: readonly BrowserName[] = ["chromium", "webkit"];

const OPTIONS = {
  base: { type: "string" },
  head: { type: "string" },
  filter: { type: "string" },
  viewports: { type: "string" },
  themes: { type: "string" },
  browsers: { type: "string" },
  concurrency: { type: "string" },
  threshold: { type: "string" },
  "no-cache": { type: "boolean" },
} as const;

const invalid = (problem: string): ParsedVisualDiffArguments => ({
  _tag: "Invalid",
  problem,
});

const parseCsv = (value: string): string[] =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item !== "");

const parseEnumList = <T extends string>(
  value: string,
  allowed: readonly T[],
): readonly T[] | undefined => {
  const items = parseCsv(value).map((item) =>
    allowed.find((candidate) => candidate === item),
  );

  if (items.length === 0 || items.includes(undefined)) {
    return undefined;
  }

  return [...new Set(items.filter((item): item is T => item !== undefined))];
};

const parseRaw = (argv: readonly string[]) =>
  parseArgs({
    args: [...argv],
    options: OPTIONS,
    strict: true,
    allowPositionals: false,
  }).values;

const parseFilter = (value: string): RegExp | undefined => {
  try {
    return new RegExp(value, "iv");
  } catch {
    return undefined;
  }
};

/** CLI の引数を解釈する。 */
export const parseVisualDiffArguments = (
  argv: readonly string[],
): ParsedVisualDiffArguments => {
  let values: ReturnType<typeof parseRaw>;

  try {
    values = parseRaw(argv);
  } catch (error) {
    return invalid(error instanceof Error ? error.message : String(error));
  }

  if (values.base === undefined || values.base === "") {
    return invalid("--base は必須です。");
  }

  const filter =
    values.filter === undefined ? undefined : parseFilter(values.filter);

  if (values.filter !== undefined && filter === undefined) {
    return invalid(`--filter の正規表現が不正です(${values.filter})。`);
  }

  const viewports =
    values.viewports === undefined
      ? [360, 1280]
      : [...new Set(parseCsv(values.viewports).map(Number))];

  if (
    viewports.length === 0 ||
    viewports.some((width) => !Number.isInteger(width) || width < 360)
  ) {
    return invalid("--viewports は 360 以上の整数で指定します。");
  }

  const themes =
    values.themes === undefined ? THEMES : parseEnumList(values.themes, THEMES);

  if (themes === undefined) {
    return invalid("--themes は light と dark だけを指定できます。");
  }

  const browsers =
    values.browsers === undefined
      ? ["chromium" as const]
      : parseEnumList(values.browsers, BROWSERS);

  if (browsers === undefined) {
    return invalid("--browsers は chromium と webkit だけを指定できます。");
  }

  const concurrency =
    values.concurrency === undefined ? 4 : Number(values.concurrency);

  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 16) {
    return invalid("--concurrency は 1〜16 の整数で指定します。");
  }

  const threshold =
    values.threshold === undefined ? 0.1 : Number(values.threshold);

  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1) {
    return invalid("--threshold は 0〜1 の数値で指定します。");
  }

  return {
    _tag: "Valid",
    base: values.base,
    head: values.head,
    filter,
    viewports,
    themes,
    browsers,
    concurrency,
    threshold,
    noCache: values["no-cache"] ?? false,
  };
};
