import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";

import * as editorViews from "../../article-editor";
import { EditArticleSection } from "../../edit-article-section";
import * as infoFields from "../article-info-fields";

import * as sessions from "@/features/articles/hooks/use-article-session";
import * as infoPanels from "@/features/articles/ui/editor/article-info-panel";
import { findBodyEditor } from "@/testing/body-editor/find-body-editor";
import { CLOSED_PREVIEW } from "@/testing/closed-preview";
import { createTestApp } from "@/testing/create-test-app";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

/** 公開中の画像と、選べない画像がある server に下書きを置き、編集の画面の記事情報の欄を開く。 */
const setUp = async ({ hasHiddenCover = false } = {}) => {
  const images = createImageRoutes([
    { title: "夕暮れの稜線" },
    { title: "港の灯り", published: false },
    { title: "変換中の空", status: "processing" },
  ]);

  const [ridge, harbor] = images.images();

  const { routes } = createArticleRoutes({
    articles: [
      {
        title: "冬の朝",
        datetime: "2026-12-01T00:00:00Z",
        cover: hasHiddenCover && harbor ? harbor : null,
      },
    ],
  });

  const app = createTestApp({
    path: "/",
    routes: { ...images.routes, ...routes },
  });

  const { api } = app.router.options.context;
  const { drafts } = await api.admin.articles.list({});
  const id = drafts[0]?.id ?? "";

  await app.router.load();

  render(<EditArticleSection back={null} id={id} preview={CLOSED_PREVIEW} />, {
    wrapper: withAppProviders(app),
  });

  await findBodyEditor();

  await userEvent.click(screen.getByRole("button", { name: "記事情報" }));

  return {
    imageId: ridge?.id,
    hiddenId: harbor?.id,
    load: () => api.admin.articles.get({ id }),
  };
};

/** 画面が作った `ArticleSession` で、5秒を待たずに保存する関数を作る。 */
const watchSession = () => {
  const hook = spyOn(sessions, "useArticleSession");

  return {
    [Symbol.dispose]: () => {
      hook.mockRestore();
    },
    flush: async (): Promise<void> => {
      const made = hook.mock.results.at(-1);

      if (made?.type !== "return") throw new Error("ArticleSession が無い");

      await made.value.flush();
    },
  };
};

const chooseCover = async () => {
  await userEvent.click(
    screen.getByRole("button", { name: "画像一覧から選ぶ（カバー）" }),
  );
  await userEvent.click(
    await screen.findByRole("radio", { name: /夕暮れの稜線/v }),
  );
  await userEvent.click(screen.getByRole("button", { name: "選択を確定" }));
  await screen.findByRole("button", { name: "差し替える（カバー）" });
};

test("カバーの画像を選ぶと記事と一緒に保存し、外すとカバーの無い記事として保存する", async () => {
  using session = watchSession();
  const { imageId, load } = await setUp();

  await chooseCover();
  await session.flush();

  expect(await load()).toMatchObject({
    coverImageId: imageId,
    title: "冬の朝",
  });

  await userEvent.click(screen.getByRole("button", { name: "外す（カバー）" }));
  await session.flush();

  expect(await load()).toMatchObject({ coverImageId: null });
});

test("公開中の画像だけを選べ、選べない画像を付けたカバーは、Dialog を閉じても残り、ほかの変更と一緒に保存できる", async () => {
  using session = watchSession();
  const { hiddenId, load } = await setUp({ hasHiddenCover: true });
  await screen.findByText("港の灯り");

  await userEvent.click(
    screen.getByRole("button", { name: "差し替える（カバー）" }),
  );
  await screen.findByRole("radio", { name: /夕暮れの稜線/v });
  expect(screen.getAllByRole("radio", { name: /稜線|港|空/v })).toHaveLength(1);
  await userEvent.click(screen.getByRole("button", { name: "キャンセル" }));

  await userEvent.type(
    screen.getByRole("textbox", { name: /^タイトル/v }),
    "に",
  );
  await session.flush();

  expect(await load()).toMatchObject({
    coverImageId: hiddenId,
    title: "冬の朝に",
  });
});

test("カバーの画像を選んでも、編集の画面と記事情報の欄の全体を再レンダリングしない", async () => {
  using editor = spyOn(editorViews, "ArticleEditor");
  using panel = spyOn(infoPanels, "ArticleInfoPanel");
  using fields = spyOn(infoFields, "ArticleInfoFields");

  await setUp();

  const count = () =>
    [editor, panel, fields].map((view) => view.mock.calls.length);

  const before = count();

  await chooseCover();

  expect(count()).toEqual(before);
});
