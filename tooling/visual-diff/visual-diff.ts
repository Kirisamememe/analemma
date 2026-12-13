import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { findMainCheckout } from "../structure/private-name-list";
import {
  parseVisualDiffArguments,
  type BrowserName,
  type ThemeName,
  type VisualDiffArguments,
} from "./arguments";
import { captureBatch, type CaptureJob } from "./capture";
import { comparePng, type SizeMismatch } from "./compare";
import { startStaticServer } from "./static-server";
import {
  buildStorybookForRef,
  buildStorybookForWorktree,
  readStoryIndex,
  type StoryEntry,
} from "./storybook-build";

type DiffRecord = {
  /** ブラウザ名。 */
  readonly browser: BrowserName;
  /** 画面の幅(px)。 */
  readonly viewport: number;
  /** story の ID。 */
  readonly storyId: string;
  /** 配色。 */
  readonly theme: ThemeName;
  /** 差分ピクセル数。 */
  readonly diffPixels: number;
  /** 総ピクセル数。 */
  readonly totalPixels: number;
  /** 寸法の違い。 */
  readonly sizeMismatch: SizeMismatch | undefined;
  /** 差分画像を保存したフォルダ。 */
  readonly dir: string;
};

type ErrorRecord = {
  /** ブラウザ名。 */
  readonly browser: BrowserName;
  /** 画面の幅(px)。 */
  readonly viewport: number;
  /** story の ID。 */
  readonly storyId: string;
  /** 配色。 */
  readonly theme: ThemeName;
  /** エラーの内容。 */
  readonly message: string;
};

const repoRoot = join(import.meta.dirname, "../..");

const USAGE =
  "使い方:bun run visual-diff -- --base <ref> [--head <ref>] [--filter <regex>] [--viewports 360,1280] [--themes light,dark] [--browsers chromium] [--concurrency 4] [--threshold 0.1] [--no-cache]";

const say = (line: string): void => {
  process.stdout.write(`${line}\n`);
};

const report = (line: string): void => {
  process.stderr.write(`${line}\n`);
};

const matchesFilter = (
  entry: StoryEntry,
  filter: RegExp | undefined,
): boolean =>
  filter === undefined || filter.test(entry.id) || filter.test(entry.title);

const safeSegment = (value: string): string =>
  value.replaceAll(/[^a-zA-Z0-9._\-]+/gv, "_");

const runTimestamp = (): string =>
  new Date().toISOString().replaceAll(/[:.]/gv, "-");

const executeVisualDiff = async (
  args: VisualDiffArguments,
): Promise<number> => {
  say(`base (${args.base}) の Storybook を用意する...`);

  const baseBuild = buildStorybookForRef({
    repoRoot,
    ref: args.base,
    noCache: args.noCache,
  });

  say(`head (${args.head ?? "working-tree"}) の Storybook を用意する...`);

  const headBuild =
    args.head === undefined
      ? buildStorybookForWorktree(repoRoot)
      : buildStorybookForRef({
          repoRoot,
          ref: args.head,
          noCache: args.noCache,
        });

  const baseServer = startStaticServer(baseBuild.dir);
  const headServer = startStaticServer(headBuild.dir);

  const runDir = join(
    findMainCheckout(repoRoot),
    ".private",
    "visual-diff",
    "runs",
    runTimestamp(),
  );

  const diffs: DiffRecord[] = [];
  const errors: ErrorRecord[] = [];

  try {
    const baseEntries = readStoryIndex(baseBuild.dir).filter((entry) =>
      matchesFilter(entry, args.filter),
    );

    const headEntries = readStoryIndex(headBuild.dir).filter((entry) =>
      matchesFilter(entry, args.filter),
    );

    const baseIds = new Set(baseEntries.map((entry) => entry.id));
    const headIds = new Set(headEntries.map((entry) => entry.id));

    const commonIds = baseEntries
      .map((entry) => entry.id)
      .filter((id) => headIds.has(id));

    const addedIds = headEntries
      .map((entry) => entry.id)
      .filter((id) => !baseIds.has(id));

    const removedIds = baseEntries
      .map((entry) => entry.id)
      .filter((id) => !headIds.has(id));

    const jobs: CaptureJob[] = commonIds.flatMap((storyId) =>
      args.themes.map((theme) => ({ storyId, theme })),
    );

    const batches = args.browsers.flatMap((browserName) =>
      args.viewports.map((viewportWidth) => ({ browserName, viewportWidth })),
    );

    say(
      `対象: ${String(commonIds.length)} story (${String(jobs.length * batches.length)} 枚) / 追加 ${String(addedIds.length)} / 削除 ${String(removedIds.length)}`,
    );

    await batches.reduce(
      (chain, { browserName, viewportWidth }) =>
        chain.then(async () => {
          say(
            `[${browserName} ${String(viewportWidth)}px] 撮影開始 (${String(jobs.length)} 枚)...`,
          );
          await captureBatch({
            browserName,
            viewportWidth,
            baseUrl: baseServer.url,
            headUrl: headServer.url,
            jobs,
            concurrency: args.concurrency,
            onPair: ({ job, basePng, headPng, error }) => {
              if (
                error !== undefined ||
                basePng === undefined ||
                headPng === undefined
              ) {
                errors.push({
                  browser: browserName,
                  viewport: viewportWidth,
                  storyId: job.storyId,
                  theme: job.theme,
                  message: error ?? "画像の取得に失敗した",
                });

                return;
              }

              const result = comparePng({
                base: basePng,
                head: headPng,
                threshold: args.threshold,
              });

              if (result.diffPng === undefined) {
                return;
              }

              const dir = join(
                runDir,
                "diffs",
                safeSegment(
                  `${job.storyId}__${browserName}__${String(viewportWidth)}__${job.theme}`,
                ),
              );

              mkdirSync(dir, { recursive: true });
              writeFileSync(join(dir, "base.png"), basePng);
              writeFileSync(join(dir, "head.png"), headPng);
              writeFileSync(join(dir, "diff.png"), result.diffPng);

              diffs.push({
                browser: browserName,
                viewport: viewportWidth,
                storyId: job.storyId,
                theme: job.theme,
                diffPixels: result.diffPixels,
                totalPixels: result.totalPixels,
                sizeMismatch: result.sizeMismatch,
                dir,
              });
            },
          });
          say(`[${browserName} ${String(viewportWidth)}px] 完了`);

          return undefined;
        }),
      Promise.resolve(),
    );

    mkdirSync(runDir, { recursive: true });
    writeFileSync(
      join(runDir, "report.json"),
      `${JSON.stringify(
        {
          base: baseBuild.label,
          head: headBuild.label,
          compared: jobs.length * batches.length,
          addedIds,
          removedIds,
          diffs,
          errors,
        },
        null,
        2,
      )}\n`,
    );

    say(
      `結果: 差分 ${String(diffs.length)} 件 / エラー ${String(errors.length)} 件 (レポート: ${join(runDir, "report.json")})`,
    );

    for (const diff of diffs) {
      say(
        `  DIFF ${diff.storyId} [${diff.browser} ${String(diff.viewport)}px ${diff.theme}] ${String(diff.diffPixels)}px -> ${diff.dir}`,
      );
    }

    for (const item of errors) {
      report(
        `  ERROR ${item.storyId} [${item.browser} ${String(item.viewport)}px ${item.theme}] ${item.message}`,
      );
    }

    return diffs.length === 0 && errors.length === 0 ? 0 : 1;
  } finally {
    baseServer.stop();
    headServer.stop();
    baseBuild.cleanup();
    headBuild.cleanup();
  }
};

const parsed = parseVisualDiffArguments(process.argv.slice(2));

if (parsed._tag === "Invalid") {
  report(`${parsed.problem}\n${USAGE}`);
  process.exitCode = 2;
} else {
  process.exitCode = await executeVisualDiff(parsed);
}
