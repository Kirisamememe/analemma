import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { TagRailError } from "@/components/list-filters/ui/tag-rail/tag-rail-error";
import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

const TITLE = "タグを読み込めませんでした";

const view = (isRetrying: boolean, onRetry: () => void = () => undefined) => (
  <TagRailError isRetrying={isRetrying} title={TITLE} onRetry={onRetry} />
);

test("読み込めなかったことを alert で伝え、「もう一度試す」ボタンで取り直せる", async () => {
  let retries = 0;

  renderWithI18n(
    view(false, () => {
      retries += 1;
    }),
    "ja",
  );

  expect(screen.getByRole("alert").textContent).toBe(TITLE);

  await userEvent.click(screen.getByRole("button", { name: "もう一度試す" }));

  expect(retries).toBe(1);
});

test("取り直している間は、ボタンを送信中にして押させない", async () => {
  let retries = 0;

  renderWithI18n(
    view(true, () => {
      retries += 1;
    }),
    "ja",
  );

  const button = screen.getByRole("button", { name: /もう一度試す/v });

  expect(
    within(button).getByRole("progressbar", { name: "処理中" }),
  ).toBeDefined();

  await userEvent.click(button);

  expect(retries).toBe(0);
});

test("取り直しも失敗したら、まだ読み込めないことを、alert を出し直して伝える", () => {
  const { rerender } = renderWithI18n(view(false), "ja");
  const first = screen.getByRole("alert");

  rerender(view(true));

  expect(screen.getByRole("alert")).toBe(first);

  rerender(view(false));

  const second = screen.getByRole("alert");

  expect(second).not.toBe(first);
  expect(second.textContent).toBe("まだ読み込めません");

  rerender(view(true));
  rerender(view(false));

  expect(screen.getByRole("alert")).not.toBe(second);
});
