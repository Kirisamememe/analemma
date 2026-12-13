import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, mock, test } from "bun:test";

import { UploadImageStatus } from "../upload-image-status";

import { useRetryFocus } from "@/features/images/upload/hooks/use-retry-focus";
import type { ImageUpload } from "@/features/images/upload/logic/image-uploads";
import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

test("送り直した画像の名前・状態・リンクを切り替え、消えた再送ボタンから画像のリンクへ focus を移す", async () => {
  const image = { id: 3, file: new File(["image"], "lake.jpg") };
  const retry = mock<(id: number) => void>();

  const Status = ({ upload }: Record<"upload", ImageUpload>) => {
    const focus = useRetryFocus({ retry, clear: () => {} });
    return (
      <UploadImageStatus
        upload={upload}
        retry={focus.retry}
        restore={focus.restore}
        imageHref={(id) => `/images/${id}`}
      />
    );
  };

  const view = renderWithI18n(
    <Status upload={{ ...image, status: "failed" }} />,
    "ja",
  );

  const button = screen.getByRole("button", { name: "lake.jpg を送り直す" });
  await userEvent.click(button);
  expect(retry).toHaveBeenCalledWith(image.id);
  view.rerender(
    <Status upload={{ ...image, status: "sending", retried: true }} />,
  );
  expect(screen.getByText("送信中")).toBeDefined();
  expect(screen.queryByRole("link")).toBeNull();
  view.rerender(
    <Status upload={{ ...image, status: "added", imageId: "lake" }} />,
  );
  const link = screen.getByRole("link", { name: /lake\.jpg.*画像を見る/v });
  expect(link.getAttribute("href")).toBe("/images/lake");
  expect(screen.getByText("追加済み")).toBeDefined();
  expect(document.activeElement).toBe(link);
});
