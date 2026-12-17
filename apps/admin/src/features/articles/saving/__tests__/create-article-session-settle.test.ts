import { describe, expect, test } from "bun:test";

import { createArticleSession } from "../create-article-session";

import type { DraftWrite } from "@/features/articles/queries/save-draft";

const OPENED_AT = "2026-12-08T11:00:00.000Z";
const SAVED: DraftWrite = { _tag: "Saved", updatedAt: OPENED_AT };

/** 保存の結果の並び(尽きたら Saved)を決めた、下書きの編集の作業。 */
const setUp = (results: DraftWrite[] = []) => {
  const sent: string[] = [];
  const editing = { body: "書き始め" };

  const session = createArticleSession({
    place: "server",
    updatedAt: OPENED_AT,
    saveDraft: ({ body }) => {
      sent.push(body);

      return Promise.resolve(results.shift() ?? SAVED);
    },
    saveBackup: () => Promise.resolve({ _tag: "Saved", savedAt: OPENED_AT }),
    updateArticle: () => Promise.resolve({ _tag: "Stale" }),
    removeBackup: () => Promise.resolve(true),
    onLeftDraft: () => undefined,
    onStale: () => undefined,
    timer: { start: () => () => undefined }, // 5秒は過ぎない
  });

  session.connect({
    read: () => ({
      slug: null,
      title: null,
      datetime: null,
      coverImageId: null,
      summary: null,
      body: editing.body,
    }),
    onSaved: () => undefined,
  });

  return {
    session,
    sent,
    edit: (body: string) => {
      editing.body = body;
      session.touch();
    },
  };
};

describe("下書きの書きかけを保存し終える操作", () => {
  test("待っている書きかけを送り終えてから、保存できたと返す", async () => {
    const { session, sent, edit } = setUp();

    edit("書き足した");

    expect(await session.settle()).toBe("Saved");
    expect(sent).toEqual(["書き足した"]);
  });

  test("書き換えていなければ、送らずに、保存できていると返す", async () => {
    const { session, sent } = setUp();

    expect(await session.settle()).toBe("Saved");
    expect(sent).toEqual([]);
  });

  test("前の保存に失敗したままなら、書き換えていなくても、もう一度送る", async () => {
    const { session, sent, edit } = setUp([{ _tag: "Failed" }]);

    edit("書き足した");

    expect(await session.settle()).toBe("Failed");
    expect(await session.settle()).toBe("Saved");
    expect(sent).toEqual(["書き足した", "書き足した"]);
  });

  test.each(["Stale", "NotDraft"] as const)(
    "ほかのタブが先に書き換えたか、下書きでなくしていたら(%s)、保存できたとは返さない",
    async (_tag) => {
      const { session, edit } = setUp([{ _tag }]);

      edit("書き足した");

      expect(await session.settle()).toBe("Stale");
    },
  );
});
