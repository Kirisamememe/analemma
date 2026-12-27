import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, mock, test } from "bun:test";

import { ImageFieldPanel, type ImageFieldState } from "../image-field-panel";

import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

test("任意の未入力欄に画像一覧への入口が一つある", async () => {
  const choose = mock(() => undefined);
  renderWithI18n(
    <ImageFieldPanel
      label="肖像"
      target="紹介 / 肖像"
      errorId="portrait-error"
      onRemove={() => undefined}
      required={false}
      state={{ _tag: "Empty" }}
      onChoose={choose}
    />,
    "ja",
  );
  const actions = screen.getAllByRole("button");
  expect(actions).toHaveLength(1);
  await userEvent.click(
    screen.getByRole("button", { name: "画像一覧から選ぶ（紹介 / 肖像）" }),
  );
  expect(choose).toHaveBeenCalledTimes(1);
  expect(screen.queryByText("必須")).toBeNull();
  expect(screen.getByText("任意")).toBeDefined();
  expect(screen.getByRole("group", { name: "肖像" })).toBeDefined();
});

test.each<ImageFieldState>([
  { _tag: "Empty" },
  { _tag: "Missing" },
  {
    _tag: "Preview",
    name: "青い海",
    alt: "",
    src: "/sea.avif",
    srcSet: "/sea.avif 400w",
    width: 400,
    height: 300,
    badge: undefined,
  },
])("操作を止めると、$_tag の欄の選ぶ・外すボタンを無効にする", (state) => {
  renderWithI18n(
    <ImageFieldPanel
      isDisabled
      label="肖像"
      target="紹介 / 肖像"
      errorId="portrait-error"
      onRemove={() => undefined}
      onChoose={() => undefined}
      required={false}
      state={state}
    />,
    "ja",
  );

  const buttons = screen.getAllByRole("button");

  expect(buttons.length).toBeGreaterThan(0);
  expect(buttons.every((button) => button.hasAttribute("disabled"))).toBe(true);
});

test("配信用の画像がなくても名前と非公開の状態を保ち、必須の画像を差し替えられる", () => {
  renderWithI18n(
    <ImageFieldPanel
      label="肖像"
      target="紹介 / 肖像"
      errorId="portrait-error"
      onRemove={() => undefined}
      onChoose={() => undefined}
      required
      state={{
        _tag: "Unavailable",
        name: "青い海",
        badge: "images.unpublished",
        tone: "neutral",
        isPending: false,
        message: "images.noDeliveryImage",
      }}
    />,
    "ja",
  );
  expect(screen.getByText("青い海")).toBeDefined();
  expect(screen.getByText("非公開")).toBeDefined();
  expect(screen.getByText("必須")).toBeDefined();
  expect(screen.getByRole("group", { name: /肖像.*必須/v })).toBeDefined();
  expect(
    screen.getByRole("button", { name: "差し替える（紹介 / 肖像）" }),
  ).toBeDefined();
  expect(screen.queryByRole("button", { name: /外す/v })).toBeNull();
});

test("画像を取得できないときは案内と差し替え・外すボタンを出し、必須なら外すボタンを出さない", async () => {
  const choose = mock(() => undefined);
  const remove = mock(() => undefined);

  const { rerender } = renderWithI18n(
    <ImageFieldPanel
      label="表紙"
      target="表紙"
      errorId="cover-error"
      onChoose={choose}
      onRemove={remove}
      required={false}
      state={{ _tag: "Missing" }}
    />,
    "ja",
  );

  expect(screen.getByText("画像がありません")).toBeDefined();
  await userEvent.click(
    screen.getByRole("button", { name: "差し替える（表紙）" }),
  );
  await userEvent.click(screen.getByRole("button", { name: "外す（表紙）" }));
  expect(choose).toHaveBeenCalledTimes(1);
  expect(remove).toHaveBeenCalledTimes(1);

  rerender(
    <ImageFieldPanel
      label="表紙"
      target="表紙"
      errorId="cover-error"
      onChoose={choose}
      onRemove={remove}
      required
      state={{ _tag: "Missing" }}
    />,
  );
  expect(screen.getByText("画像がありません")).toBeDefined();
  expect(
    screen.getByRole("button", { name: "差し替える（表紙）" }),
  ).toBeDefined();
  expect(screen.queryByRole("button", { name: /外す/v })).toBeNull();
});

test("読み込み中と取得失敗をそれぞれの状態表示で描き、失敗時は再試行を呼べる", async () => {
  const retry = mock(() => undefined);

  const { rerender } = renderWithI18n(
    <ImageFieldPanel
      label="表紙"
      target="表紙"
      errorId="cover-error"
      onChoose={() => undefined}
      onRemove={() => undefined}
      required={false}
      state={{ _tag: "Loading" }}
    />,
    "ja",
  );

  expect(screen.getByRole("status")).toBeDefined();
  expect(screen.queryByText("画像がありません")).toBeNull();

  rerender(
    <ImageFieldPanel
      label="表紙"
      target="表紙"
      errorId="cover-error"
      onChoose={() => undefined}
      onRemove={() => undefined}
      required={false}
      state={{ _tag: "Failed", isRetrying: false, onRetry: retry }}
    />,
  );

  expect(screen.getByText("画像を読み込めませんでした")).toBeDefined();
  await userEvent.click(screen.getByRole("button", { name: "もう一度試す" }));
  expect(retry).toHaveBeenCalledTimes(1);
});
