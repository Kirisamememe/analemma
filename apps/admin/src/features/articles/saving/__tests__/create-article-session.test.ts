import { describe, expect, test } from "bun:test";

import { createArticleSession } from "../create-article-session";
import type { SaveTimer } from "../create-save-scheduler";
import type { SavePlace, SaveStatus } from "../save-status";

import type { ArticleContent } from "@/features/articles/logic/article-content";
import type { DraftWrite } from "@/features/articles/queries/save-draft";
import type { LocalWrite } from "@/local-store/local-table";

const OPENED_AT = "2026-12-08T11:00:00.000Z";
const SAVED_AT = new Date("2026-12-08T12:00:00.000Z");
const LATER = new Date("2026-12-08T12:05:00.000Z");

const NEVER: SaveTimer = { start: () => () => undefined }; // 保存は flush で起こす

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
  /** 最初の保存先。 */
  readonly place: SavePlace;
  /** server への保存が返す結果の並び(尽きたら Saved)。 */
  readonly draftResults?: readonly DraftWrite["_tag"][];
  /** ブラウザへの保存が返す結果の並び(尽きたら Saved)。 */
  readonly backupResults?: readonly LocalWrite["_tag"][];
  /** 再開した書きかけを、ブラウザに残した日時。 */
  readonly restoredAt?: string | null;
  /** 開いたときに読んだ、ブラウザの書きかけを書いた日時。 */
  readonly backupSavedAt?: string | null;
};

const setUp = ({
  place,
  draftResults = [],
  backupResults = [],
  restoredAt = null,
  backupSavedAt = null,
}: SetUpOptions) => {
  const editing = { body: "書き始め" };
  const results = [...draftResults];
  const backups = [...backupResults];
  const toServer: string[] = [];
  const toBrowser: string[] = [];
  const basedOn: string[] = [];
  const draftBasedOn: string[] = [];
  const seen: (string | null)[] = [];
  const saved: string[] = [];
  const statuses: SaveStatus[] = [];
  const clock = { now: SAVED_AT };
  const left = { count: 0, backupsBefore: 0 };
  const stale = { count: 0 };
  const draftEvents: string[] = [];
  const sending: Partial<Record<"edit", () => void>> = {};

  const session = createArticleSession({
    place,
    updatedAt: OPENED_AT,
    restoredAt,
    backupSavedAt,
    saveDraft: (content, base): Promise<DraftWrite> => {
      toServer.push(content.body);
      sending.edit?.();
      draftBasedOn.push(base);

      const tag = results.shift() ?? "Saved";

      return Promise.resolve(
        tag === "Saved"
          ? { _tag: tag, updatedAt: clock.now.toISOString() }
          : { _tag: tag },
      );
    },
    saveBackup: async (
      content,
      { updatedAt, seen: known },
    ): Promise<LocalWrite> => {
      await settle(); // ブラウザに書き終えるのは、後になる

      seen.push(known);

      const tag = backups.shift() ?? "Saved";

      if (tag !== "Saved") return { _tag: tag };

      toBrowser.push(content.body);
      basedOn.push(updatedAt);

      return { _tag: "Saved", savedAt: clock.now.toISOString() };
    },
    updateArticle: () => Promise.resolve({ _tag: "Stale" }),
    publishArticle: () => Promise.resolve({ _tag: "Published" }),
    removeBackup: () => Promise.resolve(true),
    onLeftDraft: () => {
      left.count += 1;
      left.backupsBefore = toBrowser.length;
    },
    onStale: () => {
      stale.count += 1;
    },
    onDraftChange: () => {
      draftEvents.push("変更");
    },
    onDraftSaved: () => {
      draftEvents.push("保存");
    },
    now: () => clock.now,
    timer: NEVER,
  });

  session.status.subscribe(() => {
    statuses.push(session.status.get());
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
    toServer,
    toBrowser,
    basedOn,
    draftBasedOn,
    seen,
    saved,
    statuses,
    clock,
    left,
    stale,
    draftEvents,
    sending,
    disconnect,
    edit,
  };
};

describe("記事の書きかけの保存", () => {
  test("下書きは server に保存し、保存した日時を状態に出し、保存できた内容を知らせる", async () => {
    const { session, toServer, toBrowser, saved, statuses, edit } = setUp({
      place: "server",
    });

    expect(session.status.get()).toEqual({
      phase: "Idle",
      place: "server",
      lastSavedAt: OPENED_AT,
    });

    await edit("一行目");

    expect(toServer).toEqual(["一行目"]);
    expect(toBrowser).toEqual([]);
    expect(saved).toEqual(["一行目"]);
    expect(statuses).toEqual([
      { phase: "Saving", place: "server", lastSavedAt: OPENED_AT },
      { phase: "Saved", place: "server", lastSavedAt: SAVED_AT.toISOString() },
    ]);
  });

  test("保存するときに、その時点の書きかけを読む", async () => {
    const { session, editing, toServer } = setUp({ place: "server" });

    editing.body = "最初の変更";
    session.touch();
    editing.body = "保存する前の変更";
    await session.flush();

    expect(toServer).toEqual(["保存する前の変更"]);
  });

  test("公開中・非公開の記事の書きかけは、server に送らず、開いたときの最終更新日時と一緒にブラウザに残す", async () => {
    const { session, toServer, toBrowser, basedOn, edit } = setUp({
      place: "browser",
    });

    await edit("公開中の書き直し");

    expect(toServer).toEqual([]);
    expect(toBrowser).toEqual(["公開中の書き直し"]);
    expect(basedOn).toEqual([OPENED_AT]);
    expect(session.status.get()).toEqual({
      phase: "Saved",
      place: "browser",
      lastSavedAt: SAVED_AT.toISOString(),
    });
  });

  test("公開中・非公開の記事も、開いた直後は server にある記事の最終更新日時を出し、ブラウザに残せなかったらその日時を出さない", async () => {
    const { session, edit } = setUp({
      place: "browser",
      backupResults: ["Failed"],
    });

    expect(session.status.get()).toEqual({
      phase: "Idle",
      place: "server",
      lastSavedAt: OPENED_AT,
    });

    await edit("公開中の書き直し");

    expect(session.status.get()).toEqual({
      phase: "Failed",
      place: "browser",
      lastSavedAt: null,
    });
  });

  test("書きかけから再開したら、開いた直後から、書きかけをブラウザに残した日時を出し、次に残せなくてもその日時を残す", async () => {
    const restoredAt = "2026-12-08T10:30:00.000Z";

    const { session, basedOn, edit } = setUp({
      place: "browser",
      restoredAt,
      backupResults: ["Failed"],
    });

    expect(session.status.get()).toEqual({
      phase: "Idle",
      place: "browser",
      lastSavedAt: restoredAt,
    });

    await edit("再開した後の書き直し");

    expect(session.status.get()).toEqual({
      phase: "Failed",
      place: "browser",
      lastSavedAt: restoredAt,
    });

    await edit("もう一度の書き直し");

    expect(basedOn).toEqual([OPENED_AT]);
  });

  test("下書きでなくなっていたら、同じ書きかけをブラウザに残してから記事を取り直し、その後もブラウザに残す", async () => {
    const { session, toServer, toBrowser, left, edit } = setUp({
      place: "server",
      draftResults: ["NotDraft"],
    });

    await edit("別のタブで公開した後の書きかけ");

    expect(toServer).toEqual(["別のタブで公開した後の書きかけ"]);
    expect(toBrowser).toEqual(["別のタブで公開した後の書きかけ"]);
    expect(left).toEqual({ count: 1, backupsBefore: 1 });
    expect(session.status.get()).toMatchObject({
      phase: "Saved",
      place: "browser",
    });

    await edit("続きの書きかけ");

    expect(toServer).toHaveLength(1);
    expect(toBrowser).toEqual([
      "別のタブで公開した後の書きかけ",
      "続きの書きかけ",
    ]);
    expect(left.count).toBe(1);
  });

  test("下書きを保存した後に下書きでなくなったら、最後に保存できた最終更新日時と一緒にブラウザに残す", async () => {
    const { basedOn, clock, edit } = setUp({
      place: "server",
      draftResults: ["Saved", "NotDraft"],
    });

    await edit("保存できた書きかけ");
    clock.now = LATER;
    await edit("別のタブで公開した後の書きかけ");

    expect(basedOn).toEqual([SAVED_AT.toISOString()]);
  });

  test("下書きでなくなってブラウザにも残せなかったら、server に保存できた日時を、ブラウザに残した日時として出さない", async () => {
    const { session, statuses, edit } = setUp({
      place: "server",
      draftResults: ["Saved", "NotDraft"],
      backupResults: ["Failed"],
    });

    await edit("保存できた書きかけ");
    await edit("別のタブで公開した後の書きかけ");

    expect(session.status.get()).toEqual({
      phase: "Failed",
      place: "browser",
      lastSavedAt: null,
    });

    await edit("もう一度残す書きかけ");

    expect(statuses.at(-2)).toEqual({
      phase: "Saving",
      place: "browser",
      lastSavedAt: null,
    });
  });

  test("失敗したら、前に保存できた日時を保ったまま失敗を示し、次の変更でまた保存する", async () => {
    const { session, saved, clock, edit } = setUp({
      place: "server",
      draftResults: ["Saved", "Failed"],
    });

    await edit("保存できる");
    clock.now = LATER;
    await edit("送れない");

    expect(session.status.get()).toEqual({
      phase: "Failed",
      place: "server",
      lastSavedAt: SAVED_AT.toISOString(),
    });
    expect(saved).toEqual(["保存できる"]);

    await edit("また送れる");

    expect(session.status.get()).toEqual({
      phase: "Saved",
      place: "server",
      lastSavedAt: LATER.toISOString(),
    });
  });

  test("外すと、待っている保存を済ませ、その後の変更では保存しない", async () => {
    const { session, editing, toServer, disconnect } = setUp({
      place: "server",
    });

    editing.body = "離れる前の書きかけ";
    session.touch();
    disconnect();
    await settle();

    expect(toServer).toEqual(["離れる前の書きかけ"]);

    editing.body = "離れた後";
    session.touch();
    await session.flush();

    expect(toServer).toEqual(["離れる前の書きかけ"]);
  });

  test("下書きの変更と保存を知らせ、保存の間も打ち続けたら、その分を保存できるまで保存を知らせない", async () => {
    const { session, draftEvents, sending, edit } = setUp({ place: "server" });

    await edit("一行目");
    expect(draftEvents).toEqual(["変更", "保存"]);

    draftEvents.length = 0;

    sending.edit = () => {
      delete sending.edit;
      session.touch();
    };

    await edit("二行目");
    expect(draftEvents).toEqual(["変更", "変更"]);

    await session.flush();
    expect(draftEvents).toEqual(["変更", "変更", "保存"]);
  });

  test("公開中・非公開の記事の書きかけは、下書きの変更として知らせない", async () => {
    const { draftEvents, edit } = setUp({ place: "browser" });

    await edit("一行目");

    expect(draftEvents).toEqual([]);
  });

  test("下書きは、元にした最終更新日時を添えて送り、保存できたら次はその保存が返した日時を添える", async () => {
    const { draftBasedOn, clock, edit } = setUp({ place: "server" });

    await edit("一行目");
    clock.now = LATER;
    await edit("二行目");

    expect(draftBasedOn).toEqual([OPENED_AT, SAVED_AT.toISOString()]);
  });

  test("ブラウザの書きかけは、開いたときに読んだ書いた日時を添えて残し、残せたら次はその日時を添える", async () => {
    const { seen, clock, edit } = setUp({
      place: "browser",
      backupSavedAt: "2026-12-08T10:00:00.000Z",
    });

    await edit("一行目");
    clock.now = LATER;
    await edit("二行目");

    expect(seen).toEqual(["2026-12-08T10:00:00.000Z", SAVED_AT.toISOString()]);
  });

  test.each([
    { target: "下書き", place: "server", draftResults: ["Stale"] },
    { target: "ブラウザ", place: "browser", backupResults: ["Stale"] },
    {
      target: "下書きでなくなった後のブラウザ",
      place: "server",
      draftResults: ["NotDraft"],
      backupResults: ["Stale"],
    },
  ] as const)(
    "保存先の方が後から書き換えられていたら($target)、保存の状態を変えずに開き直しだけを1回頼み、その後は保存しない",
    async (options) => {
      const {
        session,
        toServer,
        toBrowser,
        saved,
        left,
        stale,
        edit,
        disconnect,
      } = setUp(options);

      const opened = session.status.get();

      await edit("放っておいたタブで打った");

      expect(stale.count).toBe(1);
      expect(left.count).toBe(0);
      expect(session.status.get()).toEqual(opened);
      expect(saved).toEqual([]);

      await edit("開き直すまでに打った");
      disconnect();
      await settle();

      expect(stale.count).toBe(1);
      expect([...toServer, ...toBrowser]).toEqual(
        options.place === "server" ? ["放っておいたタブで打った"] : [],
      );
    },
  );
});
