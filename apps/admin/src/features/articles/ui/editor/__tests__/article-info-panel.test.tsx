import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, mock, test } from "bun:test";

import { ArticleInfoPanel } from "../article-info-panel";

afterEach(cleanup);

/** 記事情報の欄を描く。 */
const renderPanel = (isWide: boolean, isOpen: boolean) => {
  const onOpenChange = mock((_isOpen: boolean): void => undefined);

  const panel = (open: boolean) => (
    <ArticleInfoPanel
      closeLabel="記事情報を閉じる"
      isOpen={open}
      isWide={isWide}
      label="記事情報"
      onOpenChange={onOpenChange}
      widthRef={() => undefined}
    >
      <p>タイトルの欄</p>
    </ArticleInfoPanel>
  );

  const { rerender } = render(panel(isOpen));

  return {
    onOpenChange,
    reopen: (open: boolean) => {
      rerender(panel(open));
    },
  };
};

describe("ArticleInfoPanel", () => {
  test("狭い幅では、記事情報をシートで出し、閉じるボタンで閉じることを知らせる", async () => {
    const { onOpenChange } = renderPanel(false, true);

    expect(
      await screen.findByRole("dialog", { name: "記事情報" }),
    ).toBeDefined();
    expect(screen.getByText("タイトルの欄")).toBeDefined();
    expect(screen.queryByRole("complementary")).toBeNull();

    await userEvent.click(
      screen.getByRole("button", { name: "記事情報を閉じる" }),
    );

    expect(onOpenChange.mock.calls).toEqual([[false]]);
  });

  test("広い幅では、記事情報を本文の右の欄に出し、閉じている間は隠す", () => {
    const { reopen } = renderPanel(true, false);

    expect(screen.queryByRole("complementary")).toBeNull();

    reopen(true);

    expect(
      screen.getByRole("complementary", { name: "記事情報" }),
    ).toBeDefined();
    expect(screen.getByText("タイトルの欄")).toBeDefined();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
