import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, mock, test } from "bun:test";
import { type ReactNode, useState } from "react";

import { Modal } from "../modal";

afterEach(cleanup);

const OpenModal = ({ isPending }: Record<"isPending", boolean>): ReactNode => {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <Modal
      closeLabel="閉じる"
      isOpen={isOpen}
      isPending={isPending}
      onOpenChange={setIsOpen}
      title="画像を追加"
    >
      <p>本文</p>
    </Modal>
  );
};

test("見出しを名前に持ち、送信中を除いて閉じるボタンで閉じられる", async () => {
  const { rerender } = render(<OpenModal isPending />);

  const close = await screen.findByRole("button", { name: "閉じる" });
  await userEvent.click(close);
  expect(screen.getByRole("dialog", { name: "画像を追加" })).toBeDefined();
  expect(
    screen.getByRole("heading", { name: "画像を追加", level: 2 }),
  ).toBeDefined();

  rerender(<OpenModal isPending={false} />);
  await userEvent.click(close);
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("送信中は、Escape でも backdrop の押下でも閉じない", async () => {
  render(<OpenModal isPending />);

  await screen.findByRole("dialog", { name: "画像を追加" });
  await userEvent.keyboard("{Escape}");
  await userEvent.click(document.body);

  expect(screen.getByRole("dialog", { name: "画像を追加" })).toBeDefined();
});

const draw = (isOpen: boolean, onClosed: () => void) => (
  <Modal
    closeLabel="閉じる"
    isOpen={isOpen}
    onClosed={onClosed}
    onOpenChange={() => undefined}
    title="画像を追加"
  >
    <p>本文</p>
  </Modal>
);

test("画面から消えたときに1度だけ知らせ、知らせる関数が替わっただけでは知らせない", async () => {
  const first = mock<() => void>();
  const second = mock<() => void>();

  const { rerender } = render(draw(true, first));

  await screen.findByRole("dialog");
  rerender(draw(true, second));
  await screen.findByRole("dialog");
  expect(first).not.toHaveBeenCalled();
  expect(second).not.toHaveBeenCalled();

  rerender(draw(false, second));
  await waitFor(() => {
    expect(second).toHaveBeenCalledTimes(1);
  });
  expect(first).not.toHaveBeenCalled();
  expect(screen.queryByRole("dialog")).toBeNull();
});
