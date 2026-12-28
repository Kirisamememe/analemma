import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, mock, spyOn, test } from "bun:test";

import { ArticleInfoPanel } from "../article-info-panel";

import * as displays from "@/components/shell/ui/hooks/use-is-displayed";

afterEach(() => {
  cleanup();
  mock.restore();
});

/** 記事情報の欄を描く。 */
const renderPanel = (isOpen: boolean) => {
  const onOpenChange = mock((_isOpen: boolean): void => undefined);

  const panel = (open: boolean) => (
    <ArticleInfoPanel
      closeLabel="記事情報を閉じる"
      isOpen={open}
      label="記事情報"
      onOpenChange={onOpenChange}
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
    const { onOpenChange } = renderPanel(true);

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
    spyOn(displays, "useIsDisplayed").mockReturnValue({
      attach: () => undefined,
      isDisplayed: true,
    });

    const { reopen } = renderPanel(false);

    expect(screen.queryByRole("complementary")).toBeNull();

    reopen(true);

    expect(
      screen.getByRole("complementary", { name: "記事情報" }),
    ).toBeDefined();
    expect(screen.getByText("タイトルの欄")).toBeDefined();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
