import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { TagPopover } from "../tag-popover";

import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

test("その他のタグを開いて Escape で閉じ、入口から操作を続けられる", async () => {
  const user = userEvent.setup();
  renderWithI18n(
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
