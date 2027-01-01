import type { ChangedFile } from "./parse-diff";
import { findProtectedPolicyPaths } from "./protected-policy-paths";

/** アーキテクチャ設計レビューの判定結果(skip・light・full)。 */
export type ArchitectureReviewTier = "skip" | "light" | "full";

/** アーキテクチャ設計レビューの要否と推奨回数。 */
export type ArchitectureReviewPlan = {
  /** 判定結果。 */
  readonly tier: ArchitectureReviewTier;
  /** 推奨する最大レビュー回数。 */
  readonly maxRounds: 0 | 1 | 2;
  /** 製品コードの変更ファイル数。 */
  readonly productFileCount: number;
  /** 製品コードの追加行数。 */
  readonly productAddedLines: number;
  /** 製品コードの変更がまたいだワークスペース一覧。 */
  readonly workspaces: readonly string[];
  /** 判定の根拠一覧。 */
  readonly reasons: readonly string[];
};

/** 判定の入力。 */
type AssessmentInput = {
  /** 差分で変わったファイル一覧。 */
  readonly files: readonly ChangedFile[];
  /** Stacked PR 全体の一括レビューか。 */
  readonly isStack?: boolean | undefined;
};

/** 差分から集計した統計値。 */
type DiffStats = {
  /** 移動元を含む全変更パス一覧。 */
  readonly allPaths: readonly string[];
  /** 製品コードの変更ファイル一覧。 */
  readonly productFiles: readonly ChangedFile[];
  /** 移動元を含む製品コードパス一覧。 */
  readonly productPaths: readonly string[];
  /** 製品コードの変更ファイル数。 */
  readonly productFileCount: number;
  /** 製品コードの追加行数。 */
  readonly productAddedLines: number;
  /** 変更がまたいだワークスペース一覧。 */
  readonly workspaces: readonly string[];
};

const LIGHT_MIN_FILES = 3;
const LIGHT_MIN_LINES = 51;
const FULL_MIN_FILES = 7;
const FULL_MIN_LINES = 201;

/** 製品コードの規模集計から除くパス。 */
export const NON_PRODUCT_PATTERNS = [
  /^bun\.lock$/v,
  /^apps\/server\/src\/db\/migrations\//v,
  /^packages\/markdown-theme\/theme\.css$/v,
  /^packages\/markdown-html\/style\.css$/v,
  /(?:^|\/)__tests__\//v,
  /\.stories\.tsx?$/v,
  /\.md$/v,
  /^tooling\/lint\/fixtures\//v,
];

const MIGRATION_PREFIX = "apps/server/src/db/migrations/";
const SHARED_PACKAGE_PATTERN = /^packages\/[^\/]+\//v;

const SKELETON_PATTERNS = [
  /^packages\/contract\//v,
  /^apps\/server\/src\/db\/(?:schema(?:\.ts|\/)|relations\.ts$)/v,
  /^apps\/server\/src\/(?:app|router|procedures)\.ts$/v,
  /^apps\/admin\/src\/(?:routes\/|app\/router\.ts$)/v,
  /^(?:(?:apps|packages)\/[^\/]+\/)?package\.json$/v,
];

const WORKSPACE_PATTERN = /^(?<workspace>(?:apps|packages|tooling)\/[^\/]+)\//v;

const isProductFile = (path: string): boolean =>
  !NON_PRODUCT_PATTERNS.some((pattern) => pattern.test(path));

const isSkeletonFile = (path: string): boolean =>
  SKELETON_PATTERNS.some((pattern) => pattern.test(path));

const summarizePaths = (paths: readonly string[]): string => {
  const [first, ...rest] = paths;

  if (first === undefined) {
    return "";
  }

  return rest.length === 0 ? first : `${first} ほか ${String(rest.length)} 件`;
};

const collectFullReasons = (stats: DiffStats, isStack: boolean): string[] => {
  const reasons: string[] = isStack ? ["Stack 全体の一括レビュー"] : [];
  const protectedPaths = findProtectedPolicyPaths(stats.allPaths);

  if (protectedPaths.length > 0) {
    reasons.push(
      `保護対象ファイル・packages/ui/ の変更がある(${summarizePaths(protectedPaths)})`,
    );
  }

  const skeletonPaths = [
    ...new Set([
      ...stats.productPaths.filter((path) => isSkeletonFile(path)),
      ...stats.allPaths.filter((path) => path.startsWith(MIGRATION_PREFIX)),
    ]),
  ].toSorted();

  if (skeletonPaths.length > 0) {
    reasons.push(
      `設計の境界や土台になるファイルの変更がある(${summarizePaths(skeletonPaths)})`,
    );
  }

  if (stats.workspaces.length >= 2) {
    reasons.push(
      `複数ワークスペースにまたがる変更(${stats.workspaces.join("・")})`,
    );
  }

  if (
    stats.productFileCount >= FULL_MIN_FILES ||
    stats.productAddedLines >= FULL_MIN_LINES
  ) {
    reasons.push(
      `製品コードの変更規模が大きい(${String(stats.productFileCount)} ファイル / +${String(stats.productAddedLines)} 行)`,
    );
  }

  return reasons;
};

const collectLightReasons = (stats: DiffStats): string[] => {
  const reasons: string[] = [];

  const sharedPackagePaths = stats.productPaths.filter((path) =>
    SHARED_PACKAGE_PATTERN.test(path),
  );

  if (sharedPackagePaths.length > 0) {
    reasons.push(
      `共有パッケージ(packages/*)の製品コード変更がある(${summarizePaths(sharedPackagePaths)})`,
    );
  }

  if (
    stats.productFileCount >= LIGHT_MIN_FILES ||
    stats.productAddedLines >= LIGHT_MIN_LINES
  ) {
    reasons.push(
      `製品コードが中規模の変更(${String(stats.productFileCount)} ファイル / +${String(stats.productAddedLines)} 行)`,
    );
  }

  const addedOrMoved = stats.productFiles
    .filter((file) => file.status === "A" || file.status === "R")
    .map((file) => file.path)
    .toSorted();

  if (addedOrMoved.length > 0) {
    reasons.push(
      `製品コードの新規追加または移動がある(${summarizePaths(addedOrMoved)})`,
    );
  }

  return reasons;
};

/** 差分からアーキテクチャ設計レビューの要否と推奨回数を判定する。 */
export const assessArchitectureReview = ({
  files,
  isStack = false,
}: AssessmentInput): ArchitectureReviewPlan => {
  const allPaths = [
    ...new Set(
      files.flatMap((file) =>
        file.previousPath === undefined
          ? [file.path]
          : [file.path, file.previousPath],
      ),
    ),
  ].toSorted();

  const productFiles = files.filter(
    (file) =>
      isProductFile(file.path) ||
      (file.previousPath !== undefined && isProductFile(file.previousPath)),
  );

  const productPaths = allPaths.filter((path) => isProductFile(path));
  const productFileCount = productFiles.length;

  const productAddedLines = productFiles.reduce(
    (sum, file) => sum + (isProductFile(file.path) ? file.addedLines : 0),
    0,
  );

  const workspaces = [
    ...new Set(
      productPaths
        .map((path) => WORKSPACE_PATTERN.exec(path)?.groups?.["workspace"])
        .filter((name) => name !== undefined),
    ),
  ].toSorted();

  const summary = { productFileCount, productAddedLines, workspaces };

  const stats: DiffStats = {
    allPaths,
    productFiles,
    productPaths,
    ...summary,
  };

  const fullReasons = collectFullReasons(stats, isStack);

  if (fullReasons.length > 0) {
    return { tier: "full", maxRounds: 2, ...summary, reasons: fullReasons };
  }

  const lightReasons = collectLightReasons(stats);

  if (lightReasons.length > 0) {
    return { tier: "light", maxRounds: 1, ...summary, reasons: lightReasons };
  }

  const skipReason =
    productFileCount === 0
      ? "保護対象の変更が無く、文書・テスト・story のみの変更"
      : `保護対象の変更も、設計の境界や土台になるファイルの変更も無く、既存製品コードの小規模変更(${String(productFileCount)} ファイル / +${String(productAddedLines)} 行)`;

  return { tier: "skip", maxRounds: 0, ...summary, reasons: [skipReason] };
};

/** 判定結果を人が読みやすいテキストに整形する。 */
export const formatArchitectureReviewPlan = (
  plan: ArchitectureReviewPlan,
): string => {
  const roundLabel =
    plan.maxRounds === 0
      ? "省略可 (0 回)"
      : `最大 ${String(plan.maxRounds)} 回`;

  const workspaceLine =
    plan.workspaces.length === 0 ? "無し" : plan.workspaces.join(", ");

  return [
    `アーキテクチャ設計レビュー判定: ${plan.tier} (${roundLabel})`,
    `製品コード変更: ${String(plan.productFileCount)} ファイル / +${String(plan.productAddedLines)} 行`,
    `対象ワークスペース: ${workspaceLine}`,
    "根拠:",
    ...plan.reasons.map((reason) => `- ${reason}`),
  ].join("\n");
};
