import { describe, expect, test } from "bun:test";

import {
  assessArchitectureReview,
  formatArchitectureReviewPlan,
} from "../assess";
import { type ChangedFile, parseGitDiff } from "../parse-diff";

const modified = (path: string, addedLines: number): ChangedFile => ({
  path,
  status: "M",
  addedLines,
});

describe("git diff の NUL 区切り出力をパースすること", () => {
  test("通常変更・新規追加・削除・リネーム・バイナリをまとめて読めること", () => {
    const nameStatusZ = [
      "M",
      "apps/admin/src/features/tags/tag-manager.tsx",
      "A",
      "apps/admin/src/features/tags/new-helper.ts",
      "D",
      "apps/admin/src/features/tags/old.ts",
      "R100",
      "packages/ui/src/old-button.tsx",
      "apps/admin/src/components/actions/new-button.tsx",
      "A",
      "apps/admin/public/logo.png",
      "",
    ].join("\0");

    const numstatZ = [
      "12\t3\tapps/admin/src/features/tags/tag-manager.tsx",
      "25\t0\tapps/admin/src/features/tags/new-helper.ts",
      "0\t10\tapps/admin/src/features/tags/old.ts",
      "4\t2\t",
      "packages/ui/src/old-button.tsx",
      "apps/admin/src/components/actions/new-button.tsx",
      "-\t-\tapps/admin/public/logo.png",
      "",
    ].join("\0");

    expect(parseGitDiff({ nameStatusZ, numstatZ })).toEqual([
      {
        path: "apps/admin/src/features/tags/tag-manager.tsx",
        status: "M",
        addedLines: 12,
      },
      {
        path: "apps/admin/src/features/tags/new-helper.ts",
        status: "A",
        addedLines: 25,
      },
      {
        path: "apps/admin/src/features/tags/old.ts",
        status: "D",
        addedLines: 0,
      },
      {
        path: "apps/admin/src/components/actions/new-button.tsx",
        status: "R",
        previousPath: "packages/ui/src/old-button.tsx",
        addedLines: 4,
      },
      {
        path: "apps/admin/public/logo.png",
        status: "A",
        addedLines: 0,
      },
    ]);
  });
});

describe("アーキテクチャ設計レビューの要否と回数を判定すること", () => {
  test("保護対象以外の文書・テスト・story のみなら skip(0回)にすること", () => {
    const plan = assessArchitectureReview({
      files: [
        modified("DECISIONS.md", 40),
        modified(
          "apps/admin/src/features/tags/__tests__/tag-manager.test.tsx",
          120,
        ),
        modified("apps/storybook/src/ui/primitives/button.stories.tsx", 80),
      ],
    });

    expect(plan).toMatchObject({
      tier: "skip",
      maxRounds: 0,
      productFileCount: 0,
      productAddedLines: 0,
    });
  });

  test("既存製品コード 2 ファイル以下かつ追加 50 行以下なら skip(0回)にすること", () => {
    const plan = assessArchitectureReview({
      files: [
        modified("apps/admin/src/features/tags/tag-manager.tsx", 30),
        modified("apps/admin/src/features/tags/tag-row.tsx", 20),
      ],
    });

    expect(plan).toMatchObject({
      tier: "skip",
      maxRounds: 0,
      productFileCount: 2,
      productAddedLines: 50,
    });
  });

  test("既存製品コードが 1 ファイルでも新規追加やリネームなら light(最大1回)にすること", () => {
    const plan = assessArchitectureReview({
      files: [
        {
          path: "apps/admin/src/features/tags/tag-helper.ts",
          status: "A",
          addedLines: 15,
        },
      ],
    });

    expect(plan).toMatchObject({
      tier: "light",
      maxRounds: 1,
      productFileCount: 1,
      productAddedLines: 15,
    });
  });

  test("製品コードが 3〜6 ファイルまたは追加 51〜200 行なら light(最大1回)にすること", () => {
    const byFiles = assessArchitectureReview({
      files: [
        modified("apps/admin/src/features/tags/a.ts", 5),
        modified("apps/admin/src/features/tags/b.ts", 5),
        modified("apps/admin/src/features/tags/c.ts", 5),
      ],
    });

    const byLines = assessArchitectureReview({
      files: [modified("apps/admin/src/features/tags/a.ts", 51)],
    });

    expect(byFiles).toMatchObject({ tier: "light", maxRounds: 1 });
    expect(byLines).toMatchObject({ tier: "light", maxRounds: 1 });
  });

  test("保護対象ファイルや packages/ui/ の変更は 1 ファイル 1 行でも full(最大2回)にすること", () => {
    const uiChange = assessArchitectureReview({
      files: [modified("packages/ui/src/primitives/button.tsx", 1)],
    });

    const agentsChange = assessArchitectureReview({
      files: [modified("AGENTS.md", 1)],
    });

    const movedFromUi = assessArchitectureReview({
      files: [
        {
          path: "apps/admin/src/components/actions/dashed-button.tsx",
          status: "R",
          previousPath: "packages/ui/src/primitives/actions/dashed-button.tsx",
          addedLines: 0,
        },
      ],
    });

    expect(uiChange).toMatchObject({ tier: "full", maxRounds: 2 });
    expect(agentsChange).toMatchObject({ tier: "full", maxRounds: 2 });
    expect(movedFromUi).toMatchObject({ tier: "full", maxRounds: 2 });
  });

  test("設計境界・骨格ファイルの変更は小規模でも full(最大2回)にすること", () => {
    expect(
      assessArchitectureReview({
        files: [modified("packages/contract/src/articles.ts", 3)],
      }),
    ).toMatchObject({ tier: "full", maxRounds: 2 });

    expect(
      assessArchitectureReview({
        files: [modified("apps/server/src/db/schema/articles.ts", 3)],
      }),
    ).toMatchObject({ tier: "full", maxRounds: 2 });

    expect(
      assessArchitectureReview({
        files: [modified("apps/admin/src/routes/tags/tags-page.tsx", 3)],
      }),
    ).toMatchObject({ tier: "full", maxRounds: 2 });

    expect(
      assessArchitectureReview({
        files: [modified("package.json", 1)],
      }),
    ).toMatchObject({ tier: "full", maxRounds: 2 });
  });

  test("複数ワークスペースにまたがる変更は小規模でも full(最大2回)にすること", () => {
    const plan = assessArchitectureReview({
      files: [
        modified("apps/admin/src/features/tags/a.ts", 2),
        modified("apps/server/src/features/tags/b.ts", 2),
      ],
    });

    expect(plan).toMatchObject({
      tier: "full",
      maxRounds: 2,
      workspaces: ["apps/admin", "apps/server"],
    });
  });

  test("7 ファイル以上または追加 201 行以上、あるいは Stack まとめレビューは full(最大2回)にすること", () => {
    const manyFiles = assessArchitectureReview({
      files: [1, 2, 3, 4, 5, 6, 7].map((index) =>
        modified(`apps/admin/src/features/tags/f${String(index)}.ts`, 1),
      ),
    });

    const manyLines = assessArchitectureReview({
      files: [modified("apps/admin/src/features/tags/a.ts", 201)],
    });

    const stackBatch = assessArchitectureReview({
      files: [modified("apps/admin/src/features/tags/a.ts", 5)],
      isStack: true,
    });

    expect(manyFiles).toMatchObject({ tier: "full", maxRounds: 2 });
    expect(manyLines).toMatchObject({ tier: "full", maxRounds: 2 });
    expect(stackBatch).toMatchObject({ tier: "full", maxRounds: 2 });
  });

  test("整形テキストにティア・回数・根拠を含めること", () => {
    const text = formatArchitectureReviewPlan(
      assessArchitectureReview({
        files: [modified("apps/admin/src/features/tags/a.ts", 10)],
      }),
    );

    expect(text).toContain("skip (省略可 (0 回))");
    expect(text).toContain("1 ファイル / +10 行");
    expect(text).toContain("根拠:");
  });
});
