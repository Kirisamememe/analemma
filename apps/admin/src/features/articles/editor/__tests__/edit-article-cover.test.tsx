import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";

import * as editorViews from "../article-editor";
import { EditArticleSection } from "../edit-article-section";
import * as infoFields from "../info/article-info-fields";

import * as sessions from "@/features/articles/hooks/use-article-session";
import * as infoPanels from "@/features/articles/ui/editor/article-info-panel";
import { createTestApp } from "@/testing/create-test-app";
import {
  CLOSED_PREVIEW,
  createFakeBodyEditors,
} from "@/testing/fake-body-editors";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

/** 画像が1枚ある server に下書きを置き、編集の画面の記事情報の欄を開く。 */
const setUp = async () => {
  const images = createImageRoutes([{ title: "夕暮れの稜線" }]);

  const { routes } = createArticleRoutes({
    articles: [{ title: "冬の朝", datetime: "2026-12-01T00:00:00Z" }],
  });

  const app = createTestApp({
    path: "/",
    routes: { ...images.routes, ...routes },
  });

  const { api } = app.router.options.context;
  const { drafts } = await api.admin.articles.drafts();
  const id = drafts[0]?.id ?? "";

  await app.router.load();

  const editors = createFakeBodyEditors();

  render(
    <EditArticleSection
      back={null}
      id={id}
      openEditor={editors.open}
      preview={CLOSED_PREVIEW}
    />,
    {
      wrapper: withAppProviders(app),
    },
  );

  await waitFor(() => {
    expect(editors.opened).toHaveLength(1);
  });

  await userEvent.click(screen.getByRole("button", { name: "記事情報" }));

  return {
    imageId: images.images()[0]?.id,
    load: () => api.admin.articles.get({ id }),
  };
};

/** 画面が作った編集の作業で、5秒を待たずに保存する関数を作る。 */
const watchSession = () => {
  const hook = spyOn(sessions, "useArticleSession");

  return {
    [Symbol.dispose]: () => {
      hook.mockRestore();
    },
    flush: async (): Promise<void> => {
      const made = hook.mock.results.at(-1);

      if (made?.type !== "return") throw new Error("編集の作業がありません");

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
