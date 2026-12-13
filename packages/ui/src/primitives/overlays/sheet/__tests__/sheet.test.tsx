import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitForElementToBeRemoved,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, mock, test } from "bun:test";
import { type ReactNode, useState } from "react";

import { Sheet } from "../sheet";
import { SheetFrame } from "../sheet-frame";

afterEach(cleanup);

/** happy-dom が出さない、シートを動かす scroll の終わりを知らせる。 */
const endSlide = (sheet: HTMLElement) => {
  fireEvent(sheet, new Event("scrollend", { bubbles: true }));
};

const OpenSheet = (): ReactNode => {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <Sheet
      closeLabel="閉じる"
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      title="記事情報"
    >
      <p>中身</p>
    </Sheet>
  );
};

test("見出しを名前に持ち、閉じるボタンで閉じる", async () => {
  render(<OpenSheet />);

  const sheet = await screen.findByRole("dialog", { name: "記事情報" });

  expect(screen.getByText("中身")).toBeDefined();

  endSlide(sheet);
  await userEvent.click(screen.getByRole("button", { name: "閉じる" }));
  endSlide(sheet);
  await waitForElementToBeRemoved(sheet);
});

test("滑り込み終えたら、Escape で閉じる", async () => {
  render(<OpenSheet />);

  const sheet = await screen.findByRole("dialog", { name: "記事情報" });

  endSlide(sheet);
  await userEvent.keyboard("{Escape}");
  endSlide(sheet);
  await waitForElementToBeRemoved(sheet);
});

test("見出しのない枠を先頭の端に開き、指定した名前で読める", async () => {
  render(
    <SheetFrame
      aria-label="詳細"
      isOpen
      onOpenChange={() => {}}
      position="start"
    >
      <p>中身</p>
    </SheetFrame>,
  );

  expect(await screen.findByRole("dialog", { name: "詳細" })).toBeDefined();
});

test("ロック中は Escape で閉じず、解除すると閉じられる", async () => {
  const onOpenChange = mock((_isOpen: boolean) => {});

  const frame = (isLocked: boolean) => (
    <SheetFrame
      aria-label="詳細"
      isLocked={isLocked}
      isOpen
      onOpenChange={onOpenChange}
    >
      <p>中身</p>
    </SheetFrame>
  );

  const view = render(frame(true));
  const sheet = await screen.findByRole("dialog", { name: "詳細" });

  endSlide(sheet);
  await userEvent.keyboard("{Escape}");
  expect(onOpenChange).not.toHaveBeenCalled();

  view.rerender(frame(false));
  await userEvent.keyboard("{Escape}");
  expect(onOpenChange).toHaveBeenCalledWith(false);
});
