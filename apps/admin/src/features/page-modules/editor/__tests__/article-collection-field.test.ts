import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { fieldDefinitions, type PageModuleContent } from "@analemma/contract";

import type { FakeRoutes } from "@/testing/create-fake-api";
import {
  createArticleRoutes,
  type FakeArticleSeed,
} from "@/testing/fake-routes/create-article-routes";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";
import { kind, page } from "@/testing/page-module-samples";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const NOTE = { id: "019a0000-0000-7000-8000-000000000001", name: "手記" };
const TRAVEL = { id: "019a0000-0000-7000-8000-000000000002", name: "旅" };

const notes = (count: number): FakeArticleSeed[] =>
  Array.from({ length: count }, (_, index) => ({
    title: `手記その${String(index + 1)}`,
    datetime: `2026-01-0${String(index + 1)}T09:00:00.000Z`,
    status: "published",
    tags: [NOTE],
  }));

/** 編集画面を開くときの、タグと記事と、保存してある中身。 */
type Opened = {
  /** 固定しておくタグの ID。 */
  readonly pinned: readonly string[];
  /** 記事。 */
  readonly articles?: readonly FakeArticleSeed[];
  /** 保存してある中身。 */
  readonly content?: PageModuleContent;
  /** 記事コレクションの項目が任意か。 */
  readonly optional?: boolean;
  /** 差し替える応答。 */
  readonly routes?: FakeRoutes;
};

const edit = ({
  pinned,
  articles = [],
  content = {},
  optional = false,
  routes = {},
}: Opened) => {
  const library = createArticleRoutes({
    articles,
    pinned,
    tags: [NOTE, TRAVEL],
  });

  const server = createPageModuleRoutes({
    kinds: [
      {
        name: kind.name,
        label: kind.label,
        fields: fieldDefinitions.parse([
          { type: "articleCollection", key: "notes", label: "記事", optional },
        ]),
      },
    ],
    pageModules: [{ ...page, content }],
  });

  const [stored] = server.pageModules();

  if (stored === undefined) throw new Error("ページモジュールがありません");

  renderApp({
    path: "/page-modules/" + stored.id,
    routes: { ...library.routes, ...server.routes, ...routes },
  });

  return server;
};

const press = async (name: string | RegExp) => {
  await userEvent.click(await screen.findByRole("button", { name }));
};

const pressSave = async () => {
  const [button] = screen.getAllByRole("button", { name: "保存" });

  if (button === undefined) throw new Error("保存のボタンがありません");

  await userEvent.click(button);
};

const save = async () => {
  await pressSave();
  await screen.findByText("ページモジュールを更新しました。");
};

test("固定タグを並び順のまま、件数を添えて見せ、選んだタグの ID を保存する", async () => {
  const server = edit({ pinned: [TRAVEL.id, NOTE.id], articles: notes(4) });

  await press("記事の一覧を選ぶ（記事）");

  const dialog = within(await screen.findByRole("dialog"));

  expect(
    dialog.getAllByRole("button").map((button) => button.textContent),
  ).toEqual(["旅0件", "手記4件"]);

  await userEvent.click(dialog.getByRole("button", { name: /手記/v }));
  await screen.findByText("公開サイトには、この4件を新しい順に渡します");
  await save();

  expect(server.pageModules()[0]?.content).toEqual({ notes: NOTE.id });
});

test("公開サイトに渡す記事を新しい順に3件並べ、残りの件数を添える", async () => {
  edit({
    pinned: [NOTE.id],
    articles: notes(5),
    content: { notes: NOTE.id },
  });

  await screen.findByText("ほか2件");

  expect(
    within(screen.getByRole("group", { name: /記事/v }))
      .getAllByRole("listitem")
      .map((item) => /手記その\d/v.exec(item.textContent)?.[0]),
  ).toEqual(["手記その5", "手記その4", "手記その3"]);
});

test("固定を外したタグが残っていれば知らせ、選び直すまで値を保って保存できる", async () => {
  const server = edit({ pinned: [TRAVEL.id], content: { notes: NOTE.id } });

  const message =
    "「手記」は固定タグではなくなりました。選び直すまで、記事は渡されません。";

  await screen.findByText(message);
  await userEvent.type(screen.getByRole("textbox", { name: "タイトル" }), "2");
  await save();
  expect(server.pageModules()[0]?.content).toEqual({ notes: NOTE.id });

  await press("選び直す（記事）");
  await press(/^旅/v);
  await waitFor(() => {
    expect(screen.queryByText(message)).toBeNull();
  });
});

test("無くなったタグが残っていれば知らせ、任意の項目なら固定タグが無くても外せる", async () => {
  const server = edit({
    pinned: [],
    content: { notes: page.id },
    optional: true,
  });

  await screen.findByText(
    "選んでいた固定タグはもうありません。選び直すまで、記事は渡されません。",
  );
  await press("外す（記事）");
  await save();

  expect(server.pageModules()[0]?.content).toEqual({});
});

test("必須の項目には、外すボタンを出さない", async () => {
  edit({ pinned: [NOTE.id], content: { notes: NOTE.id } });

  await screen.findByRole("button", { name: "差し替える（記事）" });

  expect(screen.queryByRole("button", { name: "外す（記事）" })).toBeNull();
});

test("固定タグが無ければ、タグ管理へのリンクを出す", async () => {
  edit({ pinned: [] });

  await screen.findByText("固定タグがまだありません");

  expect(
    screen
      .getAllByRole("link", { name: "タグ管理" })
      .map((link) => link.getAttribute("href")),
  ).toContain("/tags");
});

test("タグを読み込めなければ、選んである値を保ったまま保存でき、取り直すと一覧を出す", async () => {
  let isDown = true;

  const { routes } = createArticleRoutes({
    articles: notes(1),
    pinned: [NOTE.id],
  });

  const server = edit({
    pinned: [NOTE.id],
    articles: notes(1),
    content: { notes: NOTE.id },
    routes: {
      "admin/tags/list": () =>
        isDown ? failedReply() : routes["admin/tags/list"](),
    },
  });

  await screen.findByText("固定タグを読み込めませんでした");
  await userEvent.type(screen.getByRole("textbox", { name: "タイトル" }), "2");
  await save();
  expect(server.pageModules()[0]?.content).toEqual({ notes: NOTE.id });

  isDown = false;
  await press("もう一度試す");
  await screen.findByText("公開サイトには、この1件を新しい順に渡します");
});

test("記事だけを読み込めなければ、選んだタグの名前を残して知らせる", async () => {
  edit({
    pinned: [NOTE.id],
    content: { notes: NOTE.id },
    routes: { "admin/articles/list": failedReply },
  });

  await screen.findByText("記事を読み込めませんでした");

  expect(screen.getByText("手記")).toBeDefined();
  expect(
    screen.getByRole("button", { name: "差し替える（記事）" }),
  ).toBeDefined();
});

test("必須の項目を選ばずに保存すると誤りを出し、一覧を選ぶと消す", async () => {
  edit({ pinned: [NOTE.id] });

  await screen.findByRole("button", { name: "記事の一覧を選ぶ（記事）" });
  await pressSave();

  const field = within(screen.getByRole("group", { name: /記事/v }));

  await field.findByText("入力してください。");
  await press("記事の一覧を選ぶ（記事）");
  await press(/^手記/v);
  await waitFor(() => {
    expect(field.queryByText("入力してください。")).toBeNull();
  });
});

test("保存中は、差し替えと外す操作を止める", async () => {
  const pending = Promise.withResolvers<ReturnType<typeof failedReply>>();

  edit({
    pinned: [NOTE.id],
    content: { notes: NOTE.id },
    optional: true,
    routes: { "admin/pageModules/update": () => pending.promise },
  });

  const names = ["差し替える（記事）", "外す（記事）"];

  const stopped = () =>
    names.filter((name) =>
      screen.getByRole("button", { name }).hasAttribute("disabled"),
    );

  await screen.findByRole("button", { name: "差し替える（記事）" });
  expect(stopped()).toEqual([]);
  await pressSave();
  await waitFor(() => {
    expect(stopped()).toEqual(names);
  });

  pending.resolve(failedReply());
  await waitFor(() => {
    expect(stopped()).toEqual([]);
  });
});
