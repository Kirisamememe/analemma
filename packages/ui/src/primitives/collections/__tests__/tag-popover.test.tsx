import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";

import { TagPopover } from "../tag-popover";

afterEach(cleanup);

test("その他のタグを開いて Escape で閉じ、入口から操作を続けられる", async () => {
  const user = userEvent.setup();
  render(
    <TagPopover trigger="overflow" label="その他のタグ" title="タグで絞り込み">
      夕景
    </TagPopover>,
  );
  const trigger = screen.getByRole("button", { name: "その他のタグ" });
  expect(trigger.textContent).toBe("");
  await user.click(trigger);
  expect(
    await screen.findByRole("dialog", { name: "タグで絞り込み" }),
  ).toBeDefined();
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("候補が収まらないときは、タグのスクロールバーから末尾へ移動できる", async () => {
  using observe = spyOn(ResizeObserver.prototype, "observe").mockImplementation(
    (element) => {
      Object.defineProperties(element, {
        clientHeight: { configurable: true, value: 180 },
        scrollHeight: { configurable: true, value: 500 },
      });
    },
  );
  const user = userEvent.setup();
  render(
    <TagPopover trigger="add" label="タグを付ける" title="画像に付けるタグ">
      夕景
    </TagPopover>,
  );
  await user.click(screen.getByRole("button", { name: "タグを付ける" }));

  const bar = await screen.findByRole("scrollbar", {
    name: "画像に付けるタグ",
  });

  bar.focus();
  await user.keyboard("{End}");
  expect(bar.getAttribute("aria-valuenow")).toBe("100");
});
