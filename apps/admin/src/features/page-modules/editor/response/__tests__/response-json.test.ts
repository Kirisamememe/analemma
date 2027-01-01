import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, mock, spyOn, test } from "bun:test";

import { fieldDefinitions } from "@analemma/contract";

import * as displays from "@/components/shell/ui/hooks/use-is-displayed";
import type { FakeOutput, FakeRoutes } from "@/testing/create-fake-api";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";
import { changeTitle } from "@/testing/forms/change-title";
import { confirmPublication } from "@/testing/forms/confirm-publication";
import { pressSave } from "@/testing/forms/press-save";
import { WIDE_LAYOUT } from "@/testing/forms/wide-layout";
import { kind, page } from "@/testing/page-module-samples";
import { renderApp } from "@/testing/render-app";

beforeEach(() => {
  spyOn(displays, "useIsDisplayed").mockReturnValue(WIDE_LAYOUT);
});

afterEach(() => {
  cleanup();
  mock.restore();
});

const PATH = "admin/pageModules/publishedValues";
const NOTE = { id: "019a0000-0000-7000-8000-000000000001", name: "手記" };

const values = (total: number): FakeOutput<typeof PATH> => ({
  images: {},
  collections: {
    [NOTE.id]: Array.from({ length: total }, (_, index) => ({
      slug: `note-${String(index + 1)}`,
      title: `手記 ${String(index + 1)}`,
      datetime: "2026-11-28T07:30:00+09:00",
      cover: null,
      summary: null,
      listedIn: [],
    })),
  },
});

const edit = async (reply: NonNullable<FakeRoutes[typeof PATH]>) => {
  const server = createPageModuleRoutes({
    kinds: [
      {
        name: kind.name,
        label: kind.label,
        fields: fieldDefinitions.parse([
          { type: "articleCollection", key: "notes", label: "記事" },
        ]),
      },
    ],
    pageModules: [{ ...page, content: { notes: NOTE.id } }],
  });

  const { calls } = renderApp({
    path: "/page-modules/" + String(server.pageModules()[0]?.id),
    routes: {
      ...createArticleRoutes({ articles: [], pinned: [NOTE.id], tags: [NOTE] })
        .routes,
      ...server.routes,
      [PATH]: reply,
    },
  });

  return {
    info: within(
      await screen.findByRole("region", { name: "ページモジュール情報" }),
    ),
    readCount: () => calls.filter((path) => path === PATH).length,
  };
};

test("記事を読み込む間は「読み込んでいます」と書き、届いたら、最初の3件と残りの件数に替える", async () => {
  const reply = Promise.withResolvers<undefined>();

  const { info } = await edit(async () => {
    await reply.promise;

    return { output: values(5) };
  });

  expect(info.getByText("読み込んでいます")).toBeDefined();

  reply.resolve(undefined);
  await info.findByText("… ほか2件");
  expect(info.queryByText("読み込んでいます")).toBeNull();
});

test("コピーでは、画面で省いた記事も含めて、入力中の内容の JSON を渡す", async () => {
  using write = spyOn(navigator.clipboard, "writeText").mockResolvedValue(
    undefined,
  );

  const { info } = await edit(() => ({ output: values(5) }));

  await info.findByText("… ほか2件");
  await changeTitle();
  await userEvent.click(
    info.getByRole("button", { name: "レスポンスをコピー" }),
  );

  const [[text] = [""]] = write.mock.calls;

  expect(JSON.parse(text)).toMatchObject({
    title: page.title + "!",
    content: { notes: values(5).collections[NOTE.id] },
  });
  expect(
    await info.findByText("レスポンスをクリップボードにコピーしました"),
  ).toBeDefined();
});

test("読み込めなければ、値の代わりに「読み込めませんでした」と書き、コピーさせない", async () => {
  const { info } = await edit(failedReply);

  await info.findByText("読み込めませんでした");
  expect(
    info
      .getByRole("button", { name: "レスポンスをコピー" })
      .hasAttribute("disabled"),
  ).toBe(true);
});

test("文字を入力しても読み直さず、保存したときと公開を切り替えたときに読み直す", async () => {
  let total = 3;

  const { info, readCount } = await edit(() => {
    total += 1;

    return { output: values(total) };
  });

  await info.findByText("… ほか1件");
  await changeTitle();
  expect(readCount()).toBe(1);

  await pressSave();
  await info.findByText("… ほか2件");

  await userEvent.click(info.getByRole("button", { name: "公開する" }));
  await confirmPublication("公開する");
  await info.findByText("… ほか3件");
  await waitFor(() => {
    expect(readCount()).toBe(3);
  });
});
