import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, mock, spyOn, test } from "bun:test";

import { EditArticleSection } from "../edit-article-section";

import * as displays from "@/features/articles/ui/editor/hooks/use-is-displayed";
import { createTestApp } from "@/testing/create-test-app";
import {
  CLOSED_PREVIEW,
  createFakeBodyEditors,
} from "@/testing/fake-body-editors";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(() => {
  cleanup();
  mock.restore();
});

const DIARY = { id: "019c0000-0000-7000-8000-0000000000a1", name: "手記" };

/** 公開中の記事を広い幅の編集の画面で開き、記事情報の欄を出す。 */
const setUp = async () => {
  spyOn(displays, "useIsDisplayed").mockReturnValue({
    attach: () => undefined,
    isDisplayed: true,
  });

  const images = createImageRoutes([{ title: "夕暮れの稜線" }]);

  const { routes } = createArticleRoutes({
    articles: [
      {
        title: "冬の朝",
        datetime: "2026-12-01T00:00:00Z",
        status: "published",
        body: "# 冬の朝",
        tags: [DIARY],
      },
    ],
  });

  const app = createTestApp({
    path: "/",
    routes: { ...images.routes, ...routes },
  });

  const { api } = app.router.options.context;
  const { articles } = await api.admin.articles.list();
  const id = articles[0]?.id ?? "";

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
    editors,
    imageId: images.images()[0]?.id,
    load: () => api.admin.articles.get({ id }),
    canUpdate: () =>
      !screen.getByRole("button", { name: "更新" }).hasAttribute("disabled"),
    update: async () => {
      await userEvent.click(screen.getByRole("button", { name: "更新" }));
      await screen.findByText("記事を更新しました。");
    },
  };
};

test("カバーの画像を選ぶと「更新」を押せるようになり、押すとカバーも書く", async () => {
  const { imageId, load, canUpdate, update } = await setUp();

  expect(canUpdate()).toBe(false);

  await userEvent.click(
    screen.getByRole("button", { name: "画像一覧から選ぶ（カバー）" }),
  );
  await userEvent.click(
    await screen.findByRole("radio", { name: /夕暮れの稜線/v }),
  );
  await userEvent.click(screen.getByRole("button", { name: "選択を確定" }));
  await screen.findByRole("button", { name: "差し替える（カバー）" });

  expect(canUpdate()).toBe(true);

  await update();
  expect((await load()).coverImageId).toBe(imageId ?? "");
});

test("タグの付け外しだけでは「更新」を押せるようにせず、後の「更新」も断られない", async () => {
  const { editors, load, canUpdate, update } = await setUp();

  await userEvent.click(
    await screen.findByRole("button", { name: "手記を記事から外す" }),
  );
  await waitFor(async () => {
    expect((await load()).tags).toEqual([]);
  });
  expect(canUpdate()).toBe(false);

  editors.opened[0]?.write("# 冬の朝\n\n書き足した");
  await waitFor(() => {
    expect(canUpdate()).toBe(true);
  });
  await update();

  expect(await load()).toMatchObject({
    body: "# 冬の朝\n\n書き足した",
    tags: [],
  });
  expect(editors.opened).toHaveLength(1);
});
