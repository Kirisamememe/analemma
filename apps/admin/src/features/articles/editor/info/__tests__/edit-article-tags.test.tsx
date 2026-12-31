import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  waitForElementToBeRemoved,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";

import * as editorViews from "../../article-editor";
import { EditArticleSection } from "../../edit-article-section";
import * as infoFields from "../article-info-fields";

import * as sessions from "@/features/articles/hooks/use-article-session";
import * as infoPanels from "@/features/articles/ui/editor/article-info-panel";
import { findBodyEditor } from "@/testing/body-editor/find-body-editor";
import { CLOSED_PREVIEW } from "@/testing/closed-preview";
import type { FakeRoutes } from "@/testing/create-fake-api";
import { createTestApp } from "@/testing/create-test-app";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { createTagRoutes } from "@/testing/fake-routes/create-tag-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

const DIARY = { id: "019c0000-0000-7000-8000-0000000000a1", name: "手記" };
const SEA = { id: "019c0000-0000-7000-8000-0000000000a2", name: "海辺" };
const WINTER = { id: "019c0000-0000-7000-8000-0000000000a3", name: "冬" };

/** 固定タグ「手記」と「海辺」を付けた下書きを置き、編集の画面の記事情報の欄を開く。 */
const setUp = async (overrides: FakeRoutes = {}) => {
  const { routes } = createArticleRoutes({
    articles: [
      {
        title: "冬の朝",
        datetime: "2026-12-01T00:00:00Z",
        tags: [DIARY, SEA],
      },
    ],
    pinned: [DIARY.id],
    tags: [WINTER],
  });

  const app = createTestApp({ path: "/", routes: { ...routes, ...overrides } });
  const { api } = app.router.options.context;
  const { drafts } = await api.admin.articles.list({});
  const id = drafts[0]?.id ?? "";

  await app.router.load();

  render(<EditArticleSection back={null} id={id} preview={CLOSED_PREVIEW} />, {
    wrapper: withAppProviders(app),
  });

  await findBodyEditor();

  await userEvent.click(screen.getByRole("button", { name: "記事情報" }));
  await screen.findByRole("button", { name: "「手記」を記事から外す" });

  return {
    queryClient: app.queryClient,
    calls: (path: string): number =>
      app.calls.filter((call) => call === path).length,
    tagNames: async (): Promise<string[]> =>
      (await api.admin.articles.get({ id })).tags.map(({ name }) => name),
  };
};

const openPicker = async () => {
  await userEvent.click(screen.getByRole("button", { name: "タグを付ける" }));

  return screen.findByRole("textbox", { name: "タグを検索" });
};

test("タグを付け外しするとすぐ server へ送り、記事は保存しない", async () => {
  using hook = spyOn(sessions, "useArticleSession");
  const { calls, tagNames } = await setUp();

  await openPicker();
  await userEvent.click(screen.getByRole("button", { name: "冬" }));
  await screen.findByRole("button", { name: "「冬」を記事から外す" });
  expect(await tagNames()).toEqual(["手記", "海辺", "冬"]);

  await userEvent.keyboard("{Escape}");
  await userEvent.click(
    screen.getByRole("button", { name: "「手記」を記事から外す" }),
  );
  await waitFor(() => {
    expect(
      screen.queryByRole("button", { name: "「手記」を記事から外す" }),
    ).toBeNull();
  });
  expect(await tagNames()).toEqual(["海辺", "冬"]);

  const made = hook.mock.results.at(-1);

  if (made?.type !== "return") throw new Error("ArticleSession が無い");

  await made.value.flush();
  expect(calls("admin/articles/saveDraft")).toBe(0);
});

test("記事情報のシートを閉じて開き直しても、付け外ししたタグを保つ", async () => {
  await setUp();

  await userEvent.click(
    screen.getByRole("button", { name: "「手記」を記事から外す" }),
  );
  await waitFor(() => {
    expect(
      screen.queryByRole("button", { name: "「手記」を記事から外す" }),
    ).toBeNull();
  });

  const sheet = screen.getByRole("dialog", { name: "記事情報" });

  await userEvent.click(
    screen.getByRole("button", { name: "記事情報を閉じる" }),
  );
  fireEvent(sheet, new Event("scrollend", { bubbles: true }));
  await waitForElementToBeRemoved(sheet);
  await userEvent.click(screen.getByRole("button", { name: "記事情報" }));

  await screen.findByRole("button", { name: "「海辺」を記事から外す" });
  expect(
    screen.queryByRole("button", { name: "「手記」を記事から外す" }),
  ).toBeNull();
});

test("新しい名前のタグを作って、記事に付ける", async () => {
  const { tagNames } = await setUp();

  await userEvent.type(await openPicker(), "朝の散歩");
  await userEvent.click(
    screen.getByRole("button", { name: "「朝の散歩」を作成して付ける" }),
  );

  await screen.findByRole("button", { name: "「朝の散歩」を記事から外す" });
  expect(await tagNames()).toContain("朝の散歩");
});

test("記事かタグがもう無ければ、付けたことにせず、無いことを知らせる", async () => {
  await setUp({ "admin/articles/addTag": () => ({ error: "NOT_FOUND" }) });

  await openPicker();
  await userEvent.click(screen.getByRole("button", { name: "冬" }));

  await screen.findByText("記事またはタグが見つかりません");
  expect(
    screen.queryByRole("button", { name: "「冬」を記事から外す" }),
  ).toBeNull();
});

test("タグを外しても、編集の画面と記事情報の欄の全体を再レンダリングしない", async () => {
  using editor = spyOn(editorViews, "ArticleEditor");
  using panel = spyOn(infoPanels, "ArticleInfoPanel");
  using fields = spyOn(infoFields, "ArticleInfoFields");

  await setUp();

  const count = () =>
    [editor, panel, fields].map((view) => view.mock.calls.length);

  const before = count();

  expect(Math.min(...before)).toBeGreaterThan(0);
  await userEvent.click(
    screen.getByRole("button", { name: "「海辺」を記事から外す" }),
  );
  await waitFor(() => {
    expect(
      screen.queryByRole("button", { name: "「海辺」を記事から外す" }),
    ).toBeNull();
  });

  expect(count()).toEqual(before);
});

test("タグの一覧を取り直せなかったら、候補を出したまま Popover の中で知らせ、その場でやり直せる", async () => {
  const { routes } = createArticleRoutes({
    articles: [],
    tags: [WINTER, SEA],
  });

  const server = { isDown: false };

  const { queryClient } = await setUp({
    "admin/tags/list": (input) =>
      server.isDown ? failedReply() : routes["admin/tags/list"](input),
  });

  queryClient.setDefaultOptions({ queries: { retry: false } });
  await openPicker();
  server.isDown = true;
  await userEvent.click(await screen.findByRole("button", { name: "冬" }));

  await screen.findByText("最新のコンテンツを取得できませんでした");
  expect(screen.getByRole("textbox", { name: "タグを検索" })).toBeDefined();
  expect(screen.queryByText("タグを読み込めませんでした")).toBeNull();

  server.isDown = false;
  await userEvent.click(screen.getByText("もう一度試す"));
  await waitFor(() => {
    expect(
      screen.queryByText("最新のコンテンツを取得できませんでした"),
    ).toBeNull();
  });
  expect(document.activeElement).toBe(
    screen.getByRole("textbox", { name: "タグを検索" }),
  );
});

test("付けるタグの候補を、記事で多く使う順に出す", async () => {
  const travel = { id: "019c0000-0000-7000-8000-0000000000a4", name: "旅" };

  const { routes } = createTagRoutes({
    tags: [DIARY, SEA, WINTER, travel],
    pinned: [DIARY.id],
    uses: {
      images: () => [[WINTER.id], [WINTER.id]],
      articles: () => [[DIARY.id, SEA.id], [travel.id]],
    },
  });

  await setUp({ "admin/tags/list": routes["admin/tags/list"] });
  await openPicker();
  await screen.findByRole("button", { name: "旅" });

  expect(
    screen
      .getAllByRole("button", { name: /^(?:冬|旅)$/v })
      .map((choice) => choice.getAttribute("aria-label")),
  ).toEqual(["旅", "冬"]);
});
