/** 差分で変わった1ファイルの情報。 */
export type ChangedFile = {
  /** 変更後のパス。 */
  readonly path: string;
  /** git の変更ステータス。 */
  readonly status: "A" | "M" | "D" | "R" | "Other";
  /** 移動前のパス。 */
  readonly previousPath?: string | undefined;
  /** 追加された行数。 */
  readonly addedLines: number;
};

/** git diff の NUL 区切り出力。 */
type RawDiffOutput = {
  /** `--name-status -z` の出力。 */
  readonly nameStatusZ: string;
  /** `--numstat -z` の出力。 */
  readonly numstatZ: string;
};

const parseAddedCount = (raw: string): number => {
  const parsed = Number(raw);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
};

const parseNumstat = (numstatZ: string): Map<string, number> => {
  const counts = new Map<string, number>();
  const tokens = numstatZ.split("\0");

  for (let index = 0; index < tokens.length;) {
    const entry = tokens[index] ?? "";

    if (entry === "") {
      index += 1;
      continue;
    }

    const [rawAdded = "", , ...pathParts] = entry.split("\t");
    const added = parseAddedCount(rawAdded);
    const inlinePath = pathParts.join("\t");

    const targetPath =
      inlinePath === "" ? (tokens[index + 2] ?? "") : inlinePath;

    if (targetPath !== "") {
      counts.set(targetPath, added);
    }

    index += inlinePath === "" ? 3 : 1;
  }

  return counts;
};

const normalizeStatus = (raw: string): ChangedFile["status"] => {
  const head = raw[0];

  return head === "A" || head === "M" || head === "D" || head === "R"
    ? head
    : "Other";
};

/** git diff の NUL 区切り出力から変更ファイル一覧を組み立てる。 */
export const parseGitDiff = ({
  nameStatusZ,
  numstatZ,
}: RawDiffOutput): ChangedFile[] => {
  const addedByPath = parseNumstat(numstatZ);
  const tokens = nameStatusZ.split("\0");
  const files: ChangedFile[] = [];

  for (let index = 0; index < tokens.length;) {
    const rawStatus = tokens[index] ?? "";

    if (rawStatus === "") {
      index += 1;
      continue;
    }

    const isPaired = rawStatus.startsWith("R") || rawStatus.startsWith("C");
    const path = tokens[index + (isPaired ? 2 : 1)] ?? "";

    if (path !== "") {
      files.push({
        path,
        status: normalizeStatus(rawStatus),
        ...(isPaired ? { previousPath: tokens[index + 1] } : {}),
        addedLines: addedByPath.get(path) ?? 0,
      });
    }

    index += isPaired ? 3 : 2;
  }

  return files;
};
