import {
  act,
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
import * as infoFields from "../article-info-fields";
import * as saveStatuses from "../article-save-status";
import { EditArticleSection } from "../edit-article-section";
import * as wraps from "../source-wrap-control";
import * as formatControls from "../toolbar/format-controls";
import * as histories from "../toolbar/history-tool-control";

import type {
  BodyEditor,
  BodyEditorOptions,
} from "@/features/articles/editor/logic/body-editor";
import * as sessions from "@/features/articles/hooks/use-article-session";
import * as layouts from "@/features/articles/ui/editor/article-editor-layout";
import * as infoPanels from "@/features/articles/ui/editor/article-info-panel";
import * as panes from "@/features/articles/ui/editor/panes/article-editor-panes";
import * as toggles from "@/features/articles/ui/editor/toolbar/pane-toggle";
import type { FakeRoutes } from "@/testing/create-fake-api";
import { createTestApp } from "@/testing/create-test-app";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";
import { withAppProviders } from "@/testing/hook-wrappers";
import {
  EMPTY_SELECTION_AND_HISTORY,
  IDLE_FORMAT_COMMANDS,
} from "@/testing/idle-format-commands";

afterEach(cleanup);

/** happy-dom が出さない、シートを動かす scroll の終わりを知らせる。 */
const endSheetSlide = (sheet: HTMLElement) => {
  fireEvent(sheet, new Event("scrollend", { bubbles: true }));
};

const MISSING_ID = "019c0000-0000-7000-8000-0000000000ff";

const createRoutes = () =>
  createArticleRoutes({
    articles: [{ title: "冬の朝", datetime: "2026-12-01T00:00:00Z" }],
  }).routes;

/** 作り物のエディタを開いた記録。 */
type OpenedEditor = {
  /** 本文を書き換え、変わったことを知らせる。 */
  readonly write: (body: string) => void;
  /** タイトルの欄から本文の H1 に書いた文字を、書いた順に返す。 */
  readonly headings: () => readonly string[];
  /** 片付けられたか。 */
  readonly isDestroyed: () => boolean;
};

/** 編集の画面を描く条件。 */
type SetUpOptions = {
  /** 作り物の server の route。 */
  readonly routes?: FakeRoutes;
  /** 開く記事の ID。 */
  readonly id?: string;
};

const HEADING = /^# (.*)$/mv;

/** 開いた回数を数える、作り物のエディタ。 */
const createFakeEditors = () => {
  const opened: OpenedEditor[] = [];

  const open = ({ doc, onChange }: BodyEditorOptions): BodyEditor => {
    let text = doc;
    let destroyed = false;
    const headings: string[] = [];

    opened.push({
      write: (body) => {
        text = body;
        onChange();
      },
      headings: () => headings,
      isDestroyed: () => destroyed,
    });

    return {
      ...IDLE_FORMAT_COMMANDS,
      ...EMPTY_SELECTION_AND_HISTORY,
      canUndo: () => text !== doc,
      source: document.createElement("div"),
      wysiwyg: document.createElement("div"),
      value: () => text,
      length: () => text.length,
      setSourceWrapping: () => undefined,
      markSaved: () => undefined,
      firstHeading: () => HEADING.exec(text)?.[1] ?? null,
      setFirstHeading: (title) => {
        headings.push(title);
        text = HEADING.test(text)
          ? text.replace(HEADING, `# ${title}`)
          : `# ${title}\n\n${text}`;
        onChange();
      },
      destroy: () => {
        destroyed = true;
      },
    };
  };

  return { opened, open };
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
  const { drafts } = await api.admin.articles.drafts();

  await app.router.load();
  app.queryClient.setDefaultOptions({ queries: { retry: false } });

  const editors = createFakeEditors();

  render(
    <EditArticleSection
      back={null}
      id={id ?? drafts[0]?.id ?? MISSING_ID}
      openEditor={editors.open}
    />,
    { wrapper: withAppProviders(app) },
  );

  return { app, editors };
};

/** 画面が作った編集の作業で、5秒を待たずに保存する関数を作る。 */
const watchSession = () => {
  const hook = spyOn(sessions, "useArticleSession");

  return {
    [Symbol.dispose]: () => {
      hook.mockRestore();
    },
    flush: async (): Promise<void> => {
      const [made] = hook.mock.results;

      if (made?.type !== "return") throw new Error("編集の作業がありません");

      await made.value.flush();
    },
  };
};

describe("EditArticleSection", () => {
  test("読み込めなかったら、もう一度試すと記事を読み直し、公開状態を添えてエディタを開く", async () => {
    const user = userEvent.setup();
    const base = createRoutes();
    const attempts = { count: 0 };

    const { editors } = await setUp({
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
    expect(editors.opened).toHaveLength(0);

    await user.click(screen.getByRole("button", { name: "もう一度試す" }));

    await waitFor(() => {
      expect(editors.opened).toHaveLength(1);
    });
    expect(screen.getByText("下書き")).toBeDefined();
  });

  test("下書きでなくなって記事を取り直すのに失敗しても、エディタを閉じず、書きかけをブラウザに残す", async () => {
    using session = watchSession();
    const base = createRoutes();
    const attempts = { count: 0 };

    const { app, editors } = await setUp({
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

    await waitFor(() => {
      expect(editors.opened).toHaveLength(1);
    });

    const { api } = app.router.options.context;
    const { drafts } = await api.admin.articles.drafts();

    await api.admin.articles.publish({ id: drafts[0]?.id ?? MISSING_ID });

    editors.opened[0]?.write("# 冬の朝\n\n別のタブで公開した後の書きかけ");
    await session.flush();

    await screen.findByText(/にこのブラウザに保存$/v);
    await waitFor(() => {
      expect(attempts.count).toBe(2);
    });

    expect(
      screen.queryByRole("heading", { name: "記事を読み込めませんでした" }),
    ).toBeNull();
    expect(editors.opened[0]?.isDestroyed()).toBe(false);
  });

  test("記事が無ければ、無いことを知らせ、エディタを開かない", async () => {
    const { editors } = await setUp({ id: MISSING_ID });

    await screen.findByText("この記事はもうありません");
    expect(editors.opened).toHaveLength(0);
  });

  test("ソースエディタを出し入れしても、エディタを開き直さない", async () => {
    const user = userEvent.setup();
    const { editors } = await setUp();

    await waitFor(() => {
      expect(editors.opened).toHaveLength(1);
    });

    const toggle = screen.getByRole("button", { name: "ソース" });

    await user.click(toggle);
    await waitFor(() => {
      expect(toggle.getAttribute("aria-pressed")).toBe("false");
    });
    await user.click(toggle);

    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(editors.opened).toHaveLength(1);
  });

  test("記事情報のシートを開け閉めしても、エディタを開き直さず、取り消せるままにする", async () => {
    const user = userEvent.setup();
    const { editors } = await setUp();

    await waitFor(() => {
      expect(editors.opened).toHaveLength(1);
    });

    act(() => {
      editors.opened[0]?.write("# 冬の朝\n\n書き足した");
    });

    const toggle = screen.getByRole("button", { name: "記事情報" });

    await user.click(toggle);

    const sheet = await screen.findByRole("dialog", { name: "記事情報" });

    expect(toggle.getAttribute("aria-pressed")).toBe("true");

    await user.click(screen.getByRole("button", { name: "記事情報を閉じる" }));
    endSheetSlide(sheet);
    await waitForElementToBeRemoved(sheet);

    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(editors.opened).toHaveLength(1);
    expect(
      screen.getByRole("button", { name: "元に戻す" }).hasAttribute("disabled"),
    ).toBe(false);
  });

  test("記事情報の欄だけを変えても保存し、本文を書いた後は、欄の値と本文を一緒に保存する", async () => {
    using session = watchSession();
    const user = userEvent.setup();
    const { app, editors } = await setUp();

    await waitFor(() => {
      expect(editors.opened).toHaveLength(1);
    });

    const { api } = app.router.options.context;
    const { drafts } = await api.admin.articles.drafts();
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

    act(() => {
      editors.opened[0]?.write("# 冬の朝\n\n霜を踏んで歩いた");
    });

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
    const { editors } = await setUp();

    await waitFor(() => {
      expect(editors.opened).toHaveLength(1);
    });

    await user.click(screen.getByRole("button", { name: "記事情報" }));

    const title = screen.getByRole("textbox", { name: /^タイトル/v });

    await user.clear(title);
    await user.type(title, "霜の朝");

    expect(editors.opened[0]?.headings().at(-1)).toBe("霜の朝");

    const written = editors.opened[0]?.headings().length;

    act(() => {
      editors.opened[0]?.write("# 冬の終わり\n\n書き換えた本文");
    });

    expect(title).toHaveProperty("value", "冬の終わり");
    expect(editors.opened[0]?.headings()).toHaveLength(written ?? 0);
  });

  test("日時の欄で分を変えると、ブラウザの時間帯で入れた日時を保存する", async () => {
    using session = watchSession();
    const user = userEvent.setup();
    const { app, editors } = await setUp();

    await waitFor(() => {
      expect(editors.opened).toHaveLength(1);
    });

    const { api } = app.router.options.context;
    const { drafts } = await api.admin.articles.drafts();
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
    const { editors } = await setUp();

    await waitFor(() => {
      expect(editors.opened).toHaveLength(1);
    });

    await user.click(screen.getByRole("button", { name: "記事情報" }));

    const before = views.counts([]);

    await user.type(screen.getByRole("textbox", { name: /^概要/v }), "霜");

    expect(views.counts([])).toEqual(before);
  });

  test("本文を書いて保存の状態が変わっても、保存の状態・文字数・取り消しのボタンのほかを再レンダリングしない", async () => {
    using views = watchViews();
    using session = watchSession();

    const { editors } = await setUp();

    await waitFor(() => {
      expect(editors.opened).toHaveLength(1);
    });

    await userEvent.click(screen.getByRole("button", { name: "記事情報" }));

    const others = () => views.counts(["status", "length", "history"]);
    const before = others();
    const statusBefore = views.count("status");

    expect(Math.min(...before)).toBeGreaterThan(0);

    editors.opened[0]?.write("# 冬の朝\n\n書き足した");
    await session.flush();

    await screen.findByText(/に保存$/v);

    expect(views.count("status")).toBeGreaterThan(statusBefore);
    expect(others()).toEqual(before);
  });

  test("本文を打っても、文字数と取り消しのボタンのほかを再レンダリングしない", async () => {
    using views = watchViews();

    const { editors } = await setUp();

    await waitFor(() => {
      expect(editors.opened).toHaveLength(1);
    });

    await userEvent.click(screen.getByRole("button", { name: "記事情報" }));

    const others = () => views.counts(["length", "history"]);
    const before = others();
    const lengthBefore = views.count("length");
    const historyBefore = views.count("history");
    const undo = screen.getByRole("button", { name: "元に戻す" });

    expect(undo.hasAttribute("disabled")).toBe(true);

    act(() => {
      editors.opened[0]?.write("# 冬の朝\n\n書き足した本文");
    });

    expect(screen.getByText(/^14 字$/v)).toBeDefined();
    expect(undo.hasAttribute("disabled")).toBe(false);
    expect(views.count("length")).toBeGreaterThan(lengthBefore);
    expect(views.count("history")).toBeGreaterThan(historyBefore);
    expect(others()).toEqual(before);
  });
});
