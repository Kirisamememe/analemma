import { describe, expect, test } from "bun:test";

import { createArticleSession } from "../create-article-session";
import type { SaveTimer } from "../create-save-scheduler";

import type { ArticleContent } from "@/features/articles/logic/article-content";
import type { ArticleUpdate } from "@/features/articles/queries/update-article";
import type { LocalWrite } from "@/local-store/local-table";

const OPENED_AT = "2026-12-08T11:00:00.000Z";
const SAVED_AT = new Date("2026-12-08T12:00:00.000Z");
const LATER = new Date("2026-12-08T12:05:00.000Z");

const settle = (): Promise<void> =>
  new Promise((resolve) => {
    setImmediate(resolve);
  });

const contentOf = (body: string): ArticleContent => ({
  slug: "winter-morning",
  title: "冬の朝",
  datetime: null,
  coverImageId: null,
  summary: null,
  body,
});

type SetUpOptions = {
  /** 「更新」が返す結果の並び(尽きたら Saved)。 */
  readonly updateResults?: readonly Exclude<ArticleUpdate["_tag"], "Saved">[];
  /** 再開した書きかけを、ブラウザに残した日時。 */
  readonly restoredAt?: string | null;
  /** ブラウザから書きかけを消せるか。 */
  readonly canRemove?: boolean;
};

const setUp = ({
  updateResults = [],
  restoredAt = null,
  canRemove = true,
}: SetUpOptions = {}) => {
  const editing = { body: "書き始め" };
  const updates = [...updateResults];
  const toBrowser: string[] = [];
  const basedOn: string[] = [];
  const seen: (string | null)[] = [];
  const saved: string[] = [];
  const updated: string[] = [];
  const updateBasedOn: string[] = [];
  const removed: (string | null)[] = [];
  const clock = { now: SAVED_AT };
  const stale = { count: 0 };
  const sending = { hold: Promise.resolve() };
  const waiting: (() => void)[] = [];

  const timer: SaveTimer = {
    start: (run) => {
      waiting.push(run);

      return () => {
        waiting.length = 0;
      };
    },
  }; // 保存は、flush か fire で起こす

  const session = createArticleSession({
    place: "browser",
    updatedAt: OPENED_AT,
    restoredAt,
    backupSavedAt: restoredAt,
    saveDraft: () => Promise.resolve({ _tag: "Failed" }),
    saveBackup: async (
      content,
      { updatedAt, seen: known },
    ): Promise<LocalWrite> => {
      await settle(); // ブラウザに書き終えるのは、後になる

      seen.push(known);
      toBrowser.push(content.body);
      basedOn.push(updatedAt);

      return { _tag: "Saved", savedAt: clock.now.toISOString() };
    },
    updateArticle: async (content, base): Promise<ArticleUpdate> => {
      updateBasedOn.push(base);
      await sending.hold;

      const tag = updates.shift() ?? "Saved";

      if (tag === "Incomplete") return { _tag: tag, fields: ["title"] };

      if (tag !== "Saved") return { _tag: tag };

      updated.push(content.body);

      return { _tag: tag, updatedAt: clock.now.toISOString() };
    },
    publishArticle: () => Promise.resolve({ _tag: "Published" }),
    removeBackup: (known) => {
      removed.push(known);

      return Promise.resolve(canRemove);
    },
    onLeftDraft: () => undefined,
    onStale: () => {
      stale.count += 1;
    },
    now: () => clock.now,
    timer,
  });

  const disconnect = session.connect({
    read: () => contentOf(editing.body),
    onSaved: (content) => {
      saved.push(content.body);
    },
  });

  const edit = async (body: string): Promise<void> => {
    editing.body = body;
    session.touch();
    await session.flush();
  };

  return {
    session,
    editing,
    toBrowser,
    basedOn,
    seen,
    saved,
    updated,
    updateBasedOn,
    removed,
    clock,
    stale,
    sending,
    disconnect,
    edit,
    /** 5秒が過ぎたことにする。 */
    fire: () => {
      waiting.pop()?.();
    },
  };
};

describe("公開中・非公開の記事の「更新」", () => {
  test("待っている書きかけを先にブラウザに残してから、元にした最終更新日時と一緒に server に書く", async () => {
    const { session, editing, toBrowser, updated, updateBasedOn } = setUp();

    editing.body = "公開中の書き直し";
    session.touch();

    expect(await session.update()).toEqual({
      _tag: "Saved",
      updatedAt: SAVED_AT.toISOString(),
    });
    expect(toBrowser).toEqual(["公開中の書き直し"]);
    expect(updated).toEqual(["公開中の書き直し"]);
    expect(updateBasedOn).toEqual([OPENED_AT]);
  });

  test("書けたら、ブラウザの書きかけを消し、server に保存した日時を出し、次はその版を元にする", async () => {
    const {
      session,
      clock,
      saved,
      removed,
      basedOn,
      seen,
      updateBasedOn,
      edit,
    } = setUp();

    await edit("公開中の書き直し");
    clock.now = LATER;
    await session.update();

    expect(removed).toEqual([SAVED_AT.toISOString()]);
    expect(saved).toEqual(["公開中の書き直し", "公開中の書き直し"]);
    expect(session.status.get()).toEqual({
      phase: "Saved",
      place: "server",
      lastSavedAt: LATER.toISOString(),
    });

    await edit("更新した後の書き直し");
    await session.update();

    expect(basedOn).toEqual([OPENED_AT, LATER.toISOString()]);
    expect(seen).toEqual([null, null]);
    expect(updateBasedOn).toEqual([OPENED_AT, LATER.toISOString()]);
  });

  test("書けた後に書きかけを消せなかったら、残った書きかけを、次の保存で上書きできる", async () => {
    const { session, seen, edit } = setUp({ canRemove: false });

    await edit("公開中の書き直し");
    await session.update();
    await edit("更新した後の書き直し");

    expect(seen).toEqual([null, SAVED_AT.toISOString()]);
  });

  test("送っていない書きかけがあるかを、書きかけの変更と「更新」に合わせて知らせる", async () => {
    const { session, edit } = setUp();

    expect(session.hasUnsent.get()).toBe(false);

    await edit("公開中の書き直し");
    expect(session.hasUnsent.get()).toBe(true);

    await session.update();
    expect(session.hasUnsent.get()).toBe(false);
  });

  test("書きかけから再開したら、開いた直後から、送っていない書きかけがあると知らせる", () => {
    const { session } = setUp({
      restoredAt: OPENED_AT,
    });

    expect(session.hasUnsent.get()).toBe(true);
  });

  test.each(["Incomplete", "SlugTaken"] as const)(
    "%s で止まったら、書きかけと保存の状態をそのまま残す",
    async (refusal) => {
      const { session, removed, saved, edit } = setUp({
        updateResults: [refusal],
      });

      await edit("公開中の書き直し");

      const before = session.status.get();

      expect((await session.update())._tag).toBe(refusal);
      expect(removed).toEqual([]);
      expect(saved).toEqual(["公開中の書き直し"]);
      expect(session.status.get()).toEqual(before);
      expect(session.hasUnsent.get()).toBe(true);
    },
  );

  test("server の方が新しくて断られたら、開き直しを1回だけ頼み、その後は保存も更新もしない", async () => {
    const { session, stale, toBrowser, updated, removed, edit } = setUp({
      updateResults: ["Stale"],
    });

    await edit("放っておいたタブの書き直し");

    expect(await session.update()).toEqual({ _tag: "Stale" });
    expect(stale.count).toBe(1);

    await edit("断られた後の書き直し");

    expect(await session.update()).toEqual({ _tag: "Skipped" });
    expect(stale.count).toBe(1);
    expect(toBrowser).toEqual(["放っておいたタブの書き直し"]);
    expect(updated).toEqual([]);
    expect(removed).toEqual([]);
  });

  test("送っている間に打った分は、書きかけを消さずに、送り終えてから新しい版を元にして残す", async () => {
    const { session, editing, sending, toBrowser, basedOn, removed } = setUp();

    const held = Promise.withResolvers<undefined>();

    sending.hold = held.promise;
    editing.body = "送った書き直し";
    session.touch();

    const updating = session.update();

    await settle();
    await settle();
    editing.body = "送っている間の書き直し";
    session.touch();
    await session.flush();

    expect(toBrowser).toEqual(["送った書き直し"]);

    held.resolve(undefined);
    await updating;
    await session.flush();

    expect(removed).toEqual([]);
    expect(session.hasUnsent.get()).toBe(true);
    expect(toBrowser).toEqual(["送った書き直し", "送っている間の書き直し"]);
    expect(basedOn).toEqual([OPENED_AT, SAVED_AT.toISOString()]);
  });

  test("送っている間にもう一度頼んでも、重ねて送らない", async () => {
    const { session, updated, edit } = setUp();

    await edit("公開中の書き直し");

    const [first, second] = await Promise.all([
      session.update(),
      session.update(),
    ]);

    expect(first._tag).toBe("Saved");
    expect(second).toEqual({ _tag: "Skipped" });
    expect(updated).toEqual(["公開中の書き直し"]);
  });

  test("送っている間に外すと、送り終えるのを待ち、その間に打った分を残してから外す", async () => {
    const { session, editing, sending, toBrowser, disconnect } = setUp();

    const held = Promise.withResolvers<undefined>();

    sending.hold = held.promise;
    editing.body = "送った書き直し";
    session.touch();

    const updating = session.update();

    await settle();
    await settle();
    editing.body = "離れる前の書き直し";
    session.touch();
    disconnect();
    held.resolve(undefined);
    await updating;
    await settle();
    await settle();
    await settle();

    expect(toBrowser).toEqual(["送った書き直し", "離れる前の書き直し"]);
  });

  test("先にブラウザへ残している間に打った分も送り、書けたら、送った内容を書きかけとして残し直さない", async () => {
    const { session, editing, toBrowser, updated, removed } = setUp();

    editing.body = "押す前の書き直し";
    session.touch();

    const updating = session.update();

    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    editing.body = "残している間の書き直し";
    session.touch();
    await updating;
    await session.flush();

    expect(updated).toEqual(["残している間の書き直し"]);
    expect(toBrowser).toEqual(["押す前の書き直し"]);
    expect(removed).toHaveLength(1);
    expect(session.hasUnsent.get()).toBe(false);
  });

  test("送っている間に5秒が過ぎて残せなかった書きかけは、書けなかったら、送り終えてから残す", async () => {
    const { session, editing, sending, toBrowser, updateBasedOn, fire } = setUp(
      { updateResults: ["SlugTaken"] },
    );

    const held = Promise.withResolvers<undefined>();

    sending.hold = held.promise;
    editing.body = "押す前の書き直し";
    session.touch();

    const updating = session.update();

    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    editing.body = "残している間の書き直し";
    session.touch();

    while (updateBasedOn.length === 0) await settle();

    fire();
    await settle();
    held.resolve(undefined);
    await updating;
    await session.flush();

    expect(toBrowser).toEqual(["押す前の書き直し", "残している間の書き直し"]);
  });
});
