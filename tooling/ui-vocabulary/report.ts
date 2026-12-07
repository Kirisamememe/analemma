const UI_PLACE = "packages/ui";
const ADMIN_SOURCE = "apps/admin/src/";
const GROUPS = new Set(["features", "components", "routes"]);
const SCRIPT_EXTENSION = /\.tsx?$/v;

/** ui の語彙の種類。 */
export type VocabularyKind = "variant" | "utility" | "token";

/** ui の package が用意した語彙の1つ。 */
export type VocabularyEntry = {
  /** 語彙の種類。 */
  readonly kind: VocabularyKind;
  /** 語彙の名前(props の値は `Button size="sm"` の形)。 */
  readonly name: string;
};

/** 語彙を使ったファイル。 */
export type VocabularyUsage = VocabularyEntry & {
  /** 使ったファイルの、リポジトリの直下からのパス。 */
  readonly path: string;
};

/** 使う所が1か所以下の語彙。 */
export type VocabularyRow = VocabularyEntry & {
  /** 使う所(管理画面の `features/x` などと、ui の package)。 */
  readonly places: readonly string[];
};

const keyOf = ({ kind, name }: VocabularyEntry): string => `${kind}\t${name}`;

/** ファイルのパスを、使う所の単位(管理画面の `features/x` などと、ui の package)にする。 */
export const placeOf = (path: string): string => {
  if (!path.startsWith(ADMIN_SOURCE)) {
    return UI_PLACE;
  }

  const [top = "", group, ...rest] = path.slice(ADMIN_SOURCE.length).split("/");

  return GROUPS.has(top) && group !== undefined && rest.length > 0
    ? `${top}/${group}`
    : top.replace(SCRIPT_EXTENSION, "");
};

/** 語彙のうち、ui の package の外の1か所だけで使うものと、どこでも使わないものを選ぶ。 */
export const findNarrowEntries = (
  entries: readonly VocabularyEntry[],
  usages: readonly VocabularyUsage[],
): VocabularyRow[] => {
  const places = new Map<string, Set<string>>();

  for (const usage of usages) {
    const key = keyOf(usage);

    places.set(key, new Set([...(places.get(key) ?? []), placeOf(usage.path)]));
  }

  const unique = new Map(entries.map((entry) => [keyOf(entry), entry]));

  return [...unique.values()]
    .map((entry) => ({
      kind: entry.kind,
      name: entry.name,
      places: [...(places.get(keyOf(entry)) ?? [])].toSorted(),
    }))
    .filter(
      ({ places: used }) =>
        used.length === 0 || (used.length === 1 && used[0] !== UI_PLACE),
    )
    .toSorted((left, right) => keyOf(left).localeCompare(keyOf(right)));
};

const rowKey = (row: VocabularyRow): string =>
  `${keyOf(row)}\t${row.places.join(",")}`;

const KIND_LABELS: Record<VocabularyKind, string> = {
  variant: "props の値",
  utility: "utility",
  token: "token",
};

/** 比べる先にだけある行(足した語彙と、使う所が変わった語彙)を選ぶ。 */
export const findChangedRows = (
  before: readonly VocabularyRow[],
  after: readonly VocabularyRow[],
): VocabularyRow[] => {
  const previous = new Set(before.map((row) => rowKey(row)));

  return after.filter((row) => !previous.has(rowKey(row)));
};

/** 行を Markdown の表にする。 */
export const formatRows = (rows: readonly VocabularyRow[]): string =>
  [
    "| 種類 | 語彙 | 使う所 |",
    "| --- | --- | --- |",
    ...rows.map(
      ({ kind, name, places }) =>
        `| ${KIND_LABELS[kind]} | \`${name}\` | ${places.length === 0 ? "どこにも無い" : `\`${places.join("`・`")}\``} |`,
    ),
  ].join("\n");
