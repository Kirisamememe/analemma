import { describe, expect, test } from "bun:test";

import { createArticleSession } from "../create-article-session";
import type { SavePlace } from "../save-status";

import type { DraftWrite } from "@/features/articles/queries/save-draft";
import type { ArticleUpdate } from "@/features/articles/queries/update-article";

const OPENED_AT = "2026-12-08T11:00:00.000Z";

type SetUpOptions = {
  /** 最初の保存先。 */
  readonly place: SavePlace;
  /** 下書きの保存が返す結果の並び(尽きたら Saved)。 */
  readonly drafts?: readonly DraftWrite["_tag"][];
  /** 「更新」が返す結果。 */
  readonly updated?: ArticleUpdate;
};

/** 保存・更新・公開の順を記録する、編集の作業。 */
const setUp = ({
  place,
  drafts = [],
  updated = { _tag: "Saved", updatedAt: OPENED_AT },
}: SetUpOptions) => {
  const results = [...drafts];
  const steps: string[] = [];
  const editing = { body: "書き始め" };

  const session = createArticleSession({
    place,
    updatedAt: OPENED_AT,
    saveDraft: ({ body }) => {
      steps.push(`保存:${body}`);

      const _tag = results.shift() ?? "Saved";

      return Promise.resolve(
        _tag === "Saved" ? { _tag, updatedAt: OPENED_AT } : { _tag },
      );
    },
    saveBackup: () => Promise.resolve({ _tag: "Saved", savedAt: OPENED_AT }),
    updateArticle: ({ body }) => {
      steps.push(`更新:${body}`);

      return Promise.resolve(updated);
    },
    publishArticle: () => {
      steps.push("公開");

      return Promise.resolve({ _tag: "Published" });
    },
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
    steps,
    edit: (body: string) => {
      editing.body = body;
      session.touch();
    },
  };
};

describe("プレビューからの公開", () => {
  test("下書きは、待っている書きかけを保存し終えてから公開する", async () => {
    const { session, steps, edit } = setUp({ place: "server" });

    edit("書き足した");

    expect(await session.publish()).toEqual({ _tag: "Published" });
    expect(steps).toEqual(["保存:書き足した", "公開"]);
  });

  test("下書きを保存できなければ公開せず、もう一度押すと、送り直してから公開する", async () => {
    const { session, steps, edit } = setUp({
      place: "server",
      drafts: ["Failed"],
    });

    edit("書き足した");

    expect(await session.publish()).toEqual({ _tag: "NotSaved" });
    expect(await session.publish()).toEqual({ _tag: "Published" });
    expect(steps).toEqual(["保存:書き足した", "保存:書き足した", "公開"]);
  });

  test("ほかのタブが下書きを先に書き換えていたら、公開しない", async () => {
    const { session, steps, edit } = setUp({
      place: "server",
      drafts: ["Stale"],
    });

    edit("書き足した");

    expect(await session.publish()).toEqual({ _tag: "Stale" });
    expect(steps).toEqual(["保存:書き足した"]);
  });

  test("ほかのタブで下書きでなくなっていたら、書きかけを更新で書いてから公開する", async () => {
    const { session, steps, edit } = setUp({
      place: "server",
      drafts: ["NotDraft"],
    });

    edit("書き足した");

    expect(await session.publish()).toEqual({ _tag: "Published" });
    expect(steps).toEqual(["保存:書き足した", "更新:書き足した", "公開"]);
  });

  test("非公開の記事は、送っていない書きかけがあるときだけ、更新してから公開する", async () => {
    const kept = setUp({ place: "browser" });
    const edited = setUp({ place: "browser" });

    edited.edit("書き足した");
    await kept.session.publish();
    await edited.session.publish();

    expect(kept.steps).toEqual(["公開"]);
    expect(edited.steps).toEqual(["更新:書き足した", "公開"]);
  });

  test("非公開の記事の更新を断られたら、公開せずに、断られた理由を返す", async () => {
    const { session, steps, edit } = setUp({
      place: "browser",
      updated: { _tag: "SlugTaken" },
    });

    edit("書き足した");

    expect(await session.publish()).toEqual({ _tag: "SlugTaken" });
    expect(steps).toEqual(["更新:書き足した"]);
  });
});
