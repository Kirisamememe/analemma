import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, mock, test } from "bun:test";

import { MoreImages } from "../more-images";

import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

test("続きが無ければ、何も出さない", () => {
  renderWithI18n(<MoreImages next={{ _tag: "None" }} />, "ja");

  expect(screen.queryByRole("button")).toBeNull();
});

test("続きがあれば、押すと続きを読む", async () => {
  const load = mock(() => undefined);

  renderWithI18n(
    <MoreImages
      next={{
        _tag: "Available",
        isLoading: false,
        load,
      }}
    />,
    "ja",
  );

  await userEvent.click(screen.getByRole("button", { name: "さらに読み込む" }));

  expect(load).toHaveBeenCalledTimes(1);
});

test("続きを読めなければ知らせ、もう一度試すと取り直す", async () => {
  const retry = mock(() => undefined);

  renderWithI18n(
    <MoreImages
      next={{
        _tag: "Failed",
        isRetrying: false,
        retry,
      }}
    />,
    "ja",
  );

  expect(
    screen.getByRole("heading", { name: "続きの画像を読み込めませんでした" }),
  ).toBeDefined();

  await userEvent.click(screen.getByRole("button", { name: "もう一度試す" }));

  expect(retry).toHaveBeenCalledTimes(1);
});
