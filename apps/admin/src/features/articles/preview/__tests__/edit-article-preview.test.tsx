import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  waitForElementToBeRemoved,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test } from "bun:test";

import { EditArticleSection } from "@/features/articles/editor/edit-article-section";
import type { PreviewAccess } from "@/features/articles/preview/logic/preview-access";
import { createTestApp } from "@/testing/create-test-app";
import {
  CLOSED_PREVIEW,
  createFakeBodyEditors,
} from "@/testing/fake-body-editors";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

const PREVIEW: PreviewAccess = { ...CLOSED_PREVIEW, back: "編集に戻る" };

/** 下書きの編集の画面を描き、プレビューを開け閉めできるようにする。 */
const setUp = async () => {
  const { routes } = createArticleRoutes({
    articles: [
      { title: "冬の朝", datetime: "2026-12-01T00:00:00Z", body: "元の本文" },
    ],
  });

  const app = createTestApp({ path: "/", routes });

  const { drafts } =
    await app.router.options.context.api.admin.articles.drafts();

  const id = drafts[0]?.id ?? "";
  const editors = createFakeBodyEditors();

  await app.router.load();

  const screenWith = (isOpen: boolean) => (
    <EditArticleSection
      back={null}
      id={id}
      openEditor={editors.open}
      preview={{ ...PREVIEW, isOpen }}
    />
  );

  const { rerender } = render(screenWith(false), {
    wrapper: withAppProviders(app),
  });

  await waitFor(() => {
    expect(editors.opened).toHaveLength(1);
  });

  return {
    editors,
    show: (isOpen: boolean) => {
      rerender(screenWith(isOpen));
    },
  };
};

describe("EditArticleSection のプレビュー", () => {
  test("まだ保存していない書きかけを、読む形で出す", async () => {
    const { editors, show } = await setUp();

    editors.opened[0]?.write("打ったばかりの本文");
    show(true);

    expect(screen.getByText("打ったばかりの本文")).toBeDefined();
    expect(screen.getByText("編集に戻る")).toBeDefined();
  });

  test("開いている間は編集の操作を使えず、閉じると、同じエディタのまま編集に戻る", async () => {
    const { editors, show } = await setUp();

    show(true);
    const info = screen.getByRole("button", { name: "記事情報" }); // happy-dom は、inert の中の要素も役割で引ける
    info.focus();
    expect(document.activeElement).not.toBe(info);

    show(false);
    info.focus();
    expect(document.activeElement).toBe(info);
    expect(editors.opened).toHaveLength(1);
    expect(editors.opened[0]?.isDestroyed()).toBe(false);
  });

  test("狭い幅で記事情報のシートを開いたままプレビューを出すと、シートを隠し、閉じるとまた出す", async () => {
    const { show } = await setUp();

    await userEvent.click(screen.getByRole("button", { name: "記事情報" }));

    const sheet = await screen.findByRole("dialog", { name: "記事情報" });

    show(true);
    fireEvent(sheet, new Event("scrollend", { bubbles: true })); // happy-dom は、シートを動かす scroll の終わりを出さない
    await waitForElementToBeRemoved(sheet);

    show(false);
    expect(
      await screen.findByRole("dialog", { name: "記事情報" }),
    ).toBeDefined();
  });

  test("閉じてから書き足して開き直すと、新しい書きかけを出す", async () => {
    const { editors, show } = await setUp();

    show(true);
    show(false);
    editors.opened[0]?.write("書き足した本文");
    show(true);

    expect(screen.getByText("書き足した本文")).toBeDefined();
  });
});
