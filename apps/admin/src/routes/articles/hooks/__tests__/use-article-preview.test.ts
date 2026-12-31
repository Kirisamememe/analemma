import { act, cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test } from "bun:test";

import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const EDITING = "/articles/019c0000-0000-7000-8000-000000000001";

/** 下書きの編集の画面を、route を通して開く。 */
const setUp = (path = EDITING) => {
  const { routes } = createArticleRoutes({
    articles: [
      {
        title: "冬の朝",
        datetime: "2026-12-01T00:00:00Z",
        body: "# 冬の朝\n\n下書きの本文",
      },
    ],
  });

  return renderApp({ path, routes });
};

const openPreview = async (): Promise<void> => {
  await userEvent.click(
    await screen.findByRole("button", { name: "プレビュー" }),
  );
  await screen.findByRole("link", { name: "編集に戻る" });
};

const expectClosed = async (): Promise<void> => {
  await screen.findByRole("link", { name: "記事の一覧" });
  expect(screen.queryAllByRole("link", { name: "編集に戻る" })).toHaveLength(0);
};

describe("useArticlePreview", () => {
  test("プレビューを開くと URL に状態を残し、「編集に戻る」を押すと、履歴を増やさずに元の画面に戻る", async () => {
    const { history } = setUp();

    await openPreview();
    expect(history.location.href).toBe(`${EDITING}?preview=true`);

    const { length } = history;

    await userEvent.click(screen.getByRole("link", { name: "編集に戻る" }));
    await expectClosed();

    expect(history.location.href).toBe(EDITING);
    expect(history.length).toBe(length);
    expect(history.canGoBack()).toBe(false);
  });

  test("ブラウザの戻る操作でも閉じる", async () => {
    const { history } = setUp();

    await openPreview();

    act(() => {
      history.back();
    });

    await expectClosed();
  });

  test("本文の脚注へ移った後も、「編集に戻る」の1回で閉じる", async () => {
    const { history } = setUp();

    await openPreview();

    act(() => {
      history.push(`${EDITING}?preview=true#fn-1`);
    });

    await userEvent.click(screen.getByRole("link", { name: "編集に戻る" }));
    await expectClosed();

    expect(history.location.href).toBe(EDITING);
  });

  test("プレビューの URL を直に開いたときも、「編集に戻る」で編集の画面に移る", async () => {
    const { history } = setUp(`${EDITING}?preview=true`);

    await userEvent.click(
      await screen.findByRole("link", { name: "編集に戻る" }),
    );
    await expectClosed();

    expect(history.location.href).toBe(EDITING);
  });
});
