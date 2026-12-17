import { describe, expect, test } from "bun:test";

import { publishEdits } from "../publish-edits";

import type {
  UpdateOutcome,
  WriteResult,
} from "@/features/articles/saving/create-article-session";
import { createValueStore } from "@/features/articles/value-store";

/** 作り物の編集の作業の結果。 */
type SessionResults = {
  /** 下書きを保存し終えた結果。 */
  readonly settled?: WriteResult;
  /** 「更新」の結果。 */
  readonly updated?: UpdateOutcome;
  /** 送っていない書きかけがあるか。 */
  readonly hasUnsent?: boolean;
};

/** 保存と更新の結果を決めた、作り物の編集の作業と公開。 */
const setUp = ({
  settled = "Saved",
  updated = { _tag: "Saved", updatedAt: "2026-12-08T00:00:00.000Z" },
  hasUnsent = false,
}: SessionResults = {}) => {
  const steps: string[] = [];

  return {
    steps,
    session: {
      hasUnsent: createValueStore(hasUnsent).store,
      settle: () => {
        steps.push("保存");

        return Promise.resolve(settled);
      },
      update: () => {
        steps.push("更新");

        return Promise.resolve(updated);
      },
    },
    publish: () => {
      steps.push("公開");

      return Promise.resolve({ _tag: "Published" } as const);
    },
  };
};

describe("publishEdits", () => {
  test("下書きは、保存し終えてから公開する", async () => {
    const { steps, ...options } = setUp();

    expect(await publishEdits({ status: "draft", ...options })).toEqual({
      _tag: "Published",
    });
    expect(steps).toEqual(["保存", "公開"]);
  });

  test.each([
    ["Failed", "NotSaved"],
    ["Stale", "Stale"],
  ] as const)(
    "下書きを保存できなければ(%s)、公開しない",
    async (settled, result) => {
      const { steps, ...options } = setUp({ settled });

      expect(await publishEdits({ status: "draft", ...options })).toEqual({
        _tag: result,
      });
      expect(steps).toEqual(["保存"]);
    },
  );

  test("非公開の記事は、送っていない書きかけがあるときだけ、更新してから公開する", async () => {
    const kept = setUp();
    const edited = setUp({ hasUnsent: true });

    await publishEdits({ status: "unpublished", ...kept });
    await publishEdits({ status: "unpublished", ...edited });

    expect(kept.steps).toEqual(["公開"]);
    expect(edited.steps).toEqual(["更新", "公開"]);
  });

  test("非公開の記事の更新を断られたら、公開せずに、断られた理由を返す", async () => {
    const { steps, ...options } = setUp({
      hasUnsent: true,
      updated: { _tag: "SlugTaken" },
    });

    expect(await publishEdits({ status: "unpublished", ...options })).toEqual({
      _tag: "SlugTaken",
    });
    expect(steps).toEqual(["更新"]);
  });
});
