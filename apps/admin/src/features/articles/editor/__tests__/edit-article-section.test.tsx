import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  waitForElementToBeRemoved,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, spyOn, test } from "bun:test";

import * as lengths from "../article-character-count";
import * as editorViews from "../article-editor";
import * as saveStatuses from "../article-save-status";
import { EditArticleSection } from "../edit-article-section";
import * as infoFields from "../info/article-info-fields";
import * as wraps from "../source-wrap-control";
import * as formatControls from "../toolbar/format-controls";
import * as histories from "../toolbar/history-tool-control";

import * as sessions from "@/features/articles/hooks/use-article-session";
import * as layouts from "@/features/articles/ui/editor/article-editor-layout";
import * as infoPanels from "@/features/articles/ui/editor/article-info-panel";
import * as toggles from "@/features/articles/ui/editor/header/pane-toggle";
import * as panes from "@/features/articles/ui/editor/panes/article-editor-panes";
import { findBodyEditor } from "@/testing/body-editor/find-body-editor";
import { CLOSED_PREVIEW } from "@/testing/closed-preview";
import type { FakeRoutes } from "@/testing/create-fake-api";
import { createTestApp } from "@/testing/create-test-app";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

/** happy-dom が発火しない、シートを動かすスクロールの `scrollend` を代わりに発火する。 */
const endSheetSlide = (sheet: HTMLElement) => {
  fireEvent(sheet, new Event("scrollend", { bubbles: true }));
};

const MISSING_ID = "019c0000-0000-7000-8000-0000000000ff";

const createRoutes = () =>
  createArticleRoutes({
    articles: [{ title: "冬の朝", datetime: "2026-12-01T00:00:00Z" }],
  }).routes;

/** 編集の画面を描く条件。 */
type SetUpOptions = {
  /** fake の server の route。 */
  readonly routes?: FakeRoutes;
  /** 開く記事の ID。 */
  readonly id?: string;
};

/** 編集の画面の部品ごとに、描いた回数を数える。 */
const watchViews = () => {
  const spies = {
    editor: spyOn(editorViews, "ArticleEditor"),
    layout: spyOn(layouts, "ArticleEditorLayout"),
    panes: spyOn(panes, "ArticleEditorPanes"),
    toggle: spyOn(toggles, "PaneToggle"),
    info: spyOn(infoPanels, "ArticleInfoPanel"),
    fields: spyOn(infoFields, "ArticleInfoFields"),
    wrap: spyOn(wraps, "SourceWrapControl"),
    length: spyOn(lengths, "ArticleCharacterCount"),
    status: spyOn(saveStatuses, "ArticleSaveStatus"),
    controls: spyOn(formatControls, "FormatControls"),
    history: spyOn(histories, "HistoryToolControl"),
  };

  type View = keyof typeof spies;

  const views: readonly View[] = [
    "editor",
    "layout",
    "panes",
    "toggle",
    "info",
    "fields",
    "wrap",
    "length",
    "status",
    "controls",
    "history",
  ];

  const count = (view: View): number => spies[view].mock.calls.length;

  return {
    count,
    /** 除いた部品のほかの、描いた回数。 */
    counts: (excluded: readonly View[]): number[] =>
      views
        .filter((view) => !excluded.includes(view))
        .map((view) => count(view)),
    [Symbol.dispose]: () => {
      for (const spy of Object.values(spies)) spy.mockRestore();
    },
  };
};

const setUp = async ({ routes = createRoutes(), id }: SetUpOptions = {}) => {
  const app = createTestApp({ path: "/", routes });
  const { api } = app.router.options.context;
  const { drafts } = await api.admin.articles.list({});

  await app.router.load();
  app.queryClient.setDefaultOptions({ queries: { retry: false } });

  render(
    <EditArticleSection
      back={null}
      id={id ?? drafts[0]?.id ?? MISSING_ID}
      preview={CLOSED_PREVIEW}
    />,
    { wrapper: withAppProviders(app) },
  );

  return { app };
};

/** 本文のエディタを置くペイン(開いていなければ null)。 */
const queryBodyEditor = () =>
  screen.queryByRole("region", { name: "WYSIWYG エディタ" });

/** 見えているソースエディタのペイン(閉じていれば null)。 */
const querySourcePane = () =>
  screen.queryByRole("region", { name: "ソースエディタ" });

/** ソースの折り返しの切り替え(出していなければ null)。 */
const queryWrap = () =>
  screen.queryByRole("button", { name: "ソースを折り返す" });

/** 画面が作った `ArticleSession` で、5秒を待たずに保存する関数を作る。 */
const watchSession = () => {
  const hook = spyOn(sessions, "useArticleSession");

  return {
    [Symbol.dispose]: () => {
      hook.mockRestore();
    },
    flush: async (): Promise<void> => {
      const made = hook.mock.results.at(-1); // 開き直したら、新しい `ArticleSession` で保存する

      if (made?.type !== "return") throw new Error("ArticleSession が無い");

      await made.value.flush();
    },
  };
};

describe("EditArticleSection", () => {
  test("読み込めなかったら、もう一度試すと記事を読み直し、公開状態を添えてエディタを開く", async () => {
    const user = userEvent.setup();
    const base = createRoutes();
    const attempts = { count: 0 };

    await setUp({
      routes: {
        ...base,
        "admin/articles/get": (input) => {
          attempts.count += 1;

          return attempts.count === 1
            ? failedReply()
            : base["admin/articles/get"](input);
        },
      },
    });

    await screen.findByRole("heading", { name: "記事を読み込めませんでした" });
    expect(queryBodyEditor()).toBeNull();

    await user.click(screen.getByRole("button", { name: "もう一度試す" }));
    await findBodyEditor();

    expect(screen.getByText("下書き")).toBeDefined();
  });

  test("下書きでなくなって記事を取り直すのに失敗しても、エディタを閉じず、書きかけをブラウザに残す", async () => {
    using session = watchSession();
    const base = createRoutes();
    const attempts = { count: 0 };

    const { app } = await setUp({
      routes: {
        ...base,
        "admin/articles/get": (input) => {
          attempts.count += 1;

          return attempts.count === 1
            ? base["admin/articles/get"](input)
            : failedReply();
        },
      },
    });

    const editor = await findBodyEditor();

    const { api } = app.router.options.context;
    const { drafts } = await api.admin.articles.list({});

    await api.admin.articles.publish({ id: drafts[0]?.id ?? MISSING_ID });

    editor.write("# 冬の朝\n\n別のタブで公開した後の書きかけ");
    await session.flush();

    await screen.findByText(/にこのブラウザへ保存$/v);
    await waitFor(() => {
      expect(attempts.count).toBe(2);
    });

    expect(
      screen.queryByRole("heading", { name: "記事を読み込めませんでした" }),
    ).toBeNull();
    expect((await findBodyEditor()).field).toBe(editor.field);
  });

  test("ほかのタブが先に下書きを保存していたら、このタブで打った分は保存せず、通知もせず、最新の記事で開き直す", async () => {
    using session = watchSession();

    const { app } = await setUp();

    const editor = await findBodyEditor();

    const { api } = app.router.options.context;
    const { drafts } = await api.admin.articles.list({});

    const opened = await api.admin.articles.get({
      id: drafts[0]?.id ?? MISSING_ID,
    });

    const { id, slug, title, datetime, coverImageId, summary } = opened;
    const content = { slug, title, datetime, coverImageId, summary };

    await api.admin.articles.saveDraft({
      id,
      ...content,
      body: "# 冬の朝\n\nほかのタブで書いた",
      baseUpdatedAt: opened.updatedAt,
    });

    editor.write("# 冬の朝\n\n放っておいたタブで打った");
    await session.flush();

    await waitForElementToBeRemoved(editor.field);

    const reopened = await findBodyEditor();

    expect(reopened.value()).toBe("# 冬の朝\n\nほかのタブで書いた");
    expect(screen.queryByText(/保存できませんでした/v)).toBeNull();

    reopened.write("# 冬の朝\n\nほかのタブで書いた続き");
    await session.flush();

    expect(await api.admin.articles.get({ id })).toMatchObject({
      body: "# 冬の朝\n\nほかのタブで書いた続き",
    });
  });

  test("記事が無ければ、無いことを知らせ、エディタを開かない", async () => {
    await setUp({ id: MISSING_ID });

    await screen.findByText("この記事はもうありません");
    expect(queryBodyEditor()).toBeNull();
  });

  test("ソースエディタは閉じて始め、出し入れしても、エディタを開き直さない", async () => {
    const user = userEvent.setup();
    await setUp();

    const editor = await findBodyEditor();

    const toggle = screen.getByRole("button", { name: "ソース" });

    expect(querySourcePane()).toBeNull();

    await user.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(querySourcePane()).not.toBeNull();

    await user.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(querySourcePane()).toBeNull();
    expect((await findBodyEditor()).field).toBe(editor.field);
  });

  test("ソースの折り返しの切り替えは、ソースエディタを開いている間だけ出し、開き直しても選んだ状態を保つ", async () => {
    const user = userEvent.setup();
    await setUp();
    await findBodyEditor();

    const source = screen.getByRole("button", { name: "ソース" });

    expect(queryWrap()).toBeNull();

    await user.click(source);
    await user.click(screen.getByRole("button", { name: "ソースを折り返す" }));
    await user.click(source);
    expect(queryWrap()).toBeNull();

    await user.click(source);
    expect(queryWrap()?.getAttribute("aria-pressed")).toBe("false");
  });

  test("記事情報のシートを開け閉めしても、エディタを開き直さず、取り消せるままにする", async () => {
    const user = userEvent.setup();
    await setUp();

    const editor = await findBodyEditor();

    editor.write("# 冬の朝\n\n書き足した");

    const toggle = screen.getByRole("button", { name: "記事情報" });

    await user.click(toggle);

    const sheet = await screen.findByRole("dialog", { name: "記事情報" });

    expect(toggle.getAttribute("aria-pressed")).toBe("true");

    await user.click(screen.getByRole("button", { name: "記事情報を閉じる" }));
    endSheetSlide(sheet);
    await waitForElementToBeRemoved(sheet);

    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect((await findBodyEditor()).field).toBe(editor.field);
    expect(
      screen.getByRole("button", { name: "元に戻す" }).hasAttribute("disabled"),
    ).toBe(false);
  });

  test("記事情報の欄だけを変えても保存し、本文を書いた後は、欄の値と本文を一緒に保存する", async () => {
    using session = watchSession();
    const user = userEvent.setup();
    const { app } = await setUp();

    const editor = await findBodyEditor();

    const { api } = app.router.options.context;
    const { drafts } = await api.admin.articles.list({});
    const id = drafts[0]?.id ?? MISSING_ID;

    await user.click(screen.getByRole("button", { name: "記事情報" }));

    const slug = screen.getByRole("textbox", { name: /^slug/v });

    await user.clear(slug);
    await user.type(slug, "winter-morning");
    await user.type(
      screen.getByRole("textbox", { name: /^概要/v }),
      "霜の朝の散歩",
    );
    await session.flush();

    expect(await api.admin.articles.get({ id })).toMatchObject({
      slug: "winter-morning",
      summary: "霜の朝の散歩",
      title: "冬の朝",
    });

    editor.write("# 冬の朝\n\n霜を踏んで歩いた");

    await session.flush();

    expect(await api.admin.articles.get({ id })).toMatchObject({
      slug: "winter-morning",
      summary: "霜の朝の散歩",
      title: "冬の朝",
      body: "# 冬の朝\n\n霜を踏んで歩いた",
    });
  });

  test("タイトルの欄に打った文字を本文の最初の H1 に書き、本文の H1 を変えるとタイトルの欄に写す", async () => {
    const user = userEvent.setup();
    await setUp();

    const editor = await findBodyEditor();

    await user.click(screen.getByRole("button", { name: "記事情報" }));

    const title = screen.getByRole("textbox", { name: /^タイトル/v });

    await user.clear(title);
    await user.type(title, "霜の朝");

    expect(editor.value()).toMatch(/^# 霜の朝$/mv);

    editor.write("# 冬の終わり\n\n書き換えた本文");

    expect(title).toHaveProperty("value", "冬の終わり");
    expect(editor.value()).toBe("# 冬の終わり\n\n書き換えた本文");
  });

  test("日時の欄で分を変えると、ブラウザのタイムゾーンで入れた日時を保存する", async () => {
    using session = watchSession();
    const user = userEvent.setup();
    const { app } = await setUp();

    await findBodyEditor();

    const { api } = app.router.options.context;
    const { drafts } = await api.admin.articles.list({});
    const id = drafts[0]?.id ?? MISSING_ID;

    await user.click(screen.getByRole("button", { name: "記事情報" }));
    await user.click(
      screen.getByRole("spinbutton", { name: /minute.*日時/iv }),
    );
    await user.keyboard("45");
    await session.flush();

    const expected = new Date("2026-12-01T00:00:00Z");

    expected.setMinutes(45);

    const { datetime } = await api.admin.articles.get({ id });

    expect(datetime === null ? null : new Date(datetime).toISOString()).toBe(
      expected.toISOString(),
    );
  });

  test("記事情報の欄に打っても、その欄のほかを再レンダリングしない", async () => {
    using views = watchViews();
    const user = userEvent.setup();
    await setUp();

    await findBodyEditor();

    await user.click(screen.getByRole("button", { name: "記事情報" }));

    const before = views.counts([]);

    await user.type(screen.getByRole("textbox", { name: /^概要/v }), "霜");

    expect(views.counts([])).toEqual(before);
  });

  test("本文を書いて保存の状態が変わっても、保存の状態・文字数・取り消しのボタンのほかを再レンダリングしない", async () => {
    using views = watchViews();
    using session = watchSession();

    await setUp();

    const editor = await findBodyEditor();

    await userEvent.click(screen.getByRole("button", { name: "ソース" })); // 折り返しの切り替えも数える
    await userEvent.click(screen.getByRole("button", { name: "記事情報" }));

    const others = () => views.counts(["status", "length", "history"]);
    const before = others();
    const statusBefore = views.count("status");

    expect(Math.min(...before)).toBeGreaterThan(0);

    editor.write("# 冬の朝\n\n書き足した");
    await session.flush();

    await screen.findByText(/に保存$/v);

    expect(views.count("status")).toBeGreaterThan(statusBefore);
    expect(others()).toEqual(before);
  });

  test("本文を打っても、文字数と取り消しのボタンのほかを再レンダリングしない", async () => {
    using views = watchViews();

    await setUp();

    const editor = await findBodyEditor();

    await userEvent.click(screen.getByRole("button", { name: "ソース" })); // 折り返しの切り替えも数える
    await userEvent.click(screen.getByRole("button", { name: "記事情報" }));

    const others = () => views.counts(["length", "history"]);
    const before = others();
    const lengthBefore = views.count("length");
    const historyBefore = views.count("history");
    const undo = screen.getByRole("button", { name: "元に戻す" });

    expect(undo.hasAttribute("disabled")).toBe(true);

    editor.write("# 冬の朝\n\n書き足した本文");

    expect(screen.getByText(/^14 字$/v)).toBeDefined();
    expect(undo.hasAttribute("disabled")).toBe(false);
    expect(views.count("length")).toBeGreaterThan(lengthBefore);
    expect(views.count("history")).toBeGreaterThan(historyBefore);
    expect(others()).toEqual(before);
  });
});
