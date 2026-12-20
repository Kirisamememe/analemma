import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, mock, test } from "bun:test";

import { ImageFieldPanel } from "../../image-field-panel";

import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

test("タッチで最初にボタンの位置を押すと画像の操作を表示し、もう一度押すと実行する", () => {
  const choose = mock(() => undefined);

  renderWithI18n(
    <ImageFieldPanel
      label="表紙"
      target="表紙"
      errorId="cover-error"
      onRemove={() => undefined}
      onChoose={choose}
      required={false}
      state={{
        _tag: "Preview",
        name: "夕暮れの稜線",
        alt: "夕日の残る空",
        src: "/media/dusk-ridge-400.avif",
        srcSet: "/media/dusk-ridge-400.avif 400w",
        width: 400,
        height: 300,
        badge: undefined,
      }}
    />,
    "ja",
  );

  const button = screen.getByRole("button", { name: "差し替える（表紙）" });

  const tap = () => {
    fireEvent.pointerDown(button, { pointerType: "touch" });
    fireEvent.pointerUp(button, { pointerType: "touch" });
    fireEvent.click(button, { detail: 1 });
  };

  tap();
  expect(choose).not.toHaveBeenCalled();
  tap();
  expect(choose).toHaveBeenCalledTimes(1);
  fireEvent.pointerDown(document.body, { pointerType: "touch" });
  tap();
  expect(choose).toHaveBeenCalledTimes(1);
  fireEvent.focusIn(document.body);
  tap();
  expect(choose).toHaveBeenCalledTimes(1);
});
