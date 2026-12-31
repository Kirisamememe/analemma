import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitForElementToBeRemoved,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test } from "bun:test";

import { EditArticleSection } from "@/features/articles/editor/edit-article-section";
import type { PreviewAccess } from "@/features/articles/preview/logic/preview-access";
import { findBodyEditor } from "@/testing/body-editor/find-body-editor";
import { CLOSED_PREVIEW } from "@/testing/closed-preview";
import { createTestApp } from "@/testing/create-test-app";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

const PREVIEW: PreviewAccess = { ...CLOSED_PREVIEW, back: "編集に戻る" };

/** プレビューに描いた本文の中を探す。 */
const previewed = () => within(screen.getByRole("article"));

/** 下書きの編集の画面を描き、プレビューを開け閉めできるようにする。 */
const setUp = async () => {
  const { routes } = createArticleRoutes({
    articles: [
      { title: "冬の朝", datetime: "2026-12-01T00:00:00Z", body: "元の本文" },
    ],
  });

  const app = createTestApp({ path: "/", routes });

  const { drafts } = await app.router.options.context.api.admin.articles.list(
    {},
  );

  const id = drafts[0]?.id ?? "";
  await app.router.load();

  const screenWith = (isOpen: boolean) => (
    <EditArticleSection back={null} id={id} preview={{ ...PREVIEW, isOpen }} />
  );

  const { rerender } = render(screenWith(false), {
    wrapper: withAppProviders(app),
  });

  const editor = await findBodyEditor();

  return {
    editor,
    show: (isOpen: boolean) => {
      rerender(screenWith(isOpen));
    },
  };
};

describe("EditArticleSection のプレビュー", () => {
  test("まだ保存していない書きかけを、読者が読むときの体裁で出す", async () => {
    const { editor, show } = await setUp();

    editor.write("打ったばかりの本文");
    show(true);

    expect(previewed().getByText("打ったばかりの本文")).toBeDefined();
    expect(screen.getByText("編集に戻る")).toBeDefined();
  });

  test("開いている間は編集の操作を使えず、閉じると、同じエディタのまま編集に戻る", async () => {
    const { editor, show } = await setUp();

    show(true);
    const info = screen.getByRole("button", { name: "記事情報" }); // happy-dom では、inert の中の要素も role で取得できる
    info.focus();
    expect(document.activeElement).not.toBe(info);

    show(false);
    info.focus();
    expect(document.activeElement).toBe(info);
    expect((await findBodyEditor()).field).toBe(editor.field);
  });

  test("狭い幅で記事情報のシートを開いたままプレビューを出すと、シートを隠し、閉じるとまた出す", async () => {
    const { show } = await setUp();

    await userEvent.click(screen.getByRole("button", { name: "記事情報" }));

    const sheet = await screen.findByRole("dialog", { name: "記事情報" });

    show(true);
    fireEvent(sheet, new Event("scrollend", { bubbles: true })); // happy-dom は、シートの `scrollend` を発火しない
    await waitForElementToBeRemoved(sheet);

    show(false);
    expect(
      await screen.findByRole("dialog", { name: "記事情報" }),
    ).toBeDefined();
  });

  test("閉じてから書き足して開き直すと、新しい書きかけを出す", async () => {
    const { editor, show } = await setUp();

    show(true);
    show(false);
    editor.write("書き足した本文");
    show(true);

    expect(previewed().getByText("書き足した本文")).toBeDefined();
  });
});
