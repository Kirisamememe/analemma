import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, mock, test } from "bun:test";
import { createRef } from "react";

import type { TagCondition, TagSelection } from "../logic/tag-selection";
import { TagFilter } from "../tag-filter";

import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

const SEA = { id: "sea", name: "海", pinned: true, count: 2 };

const SKY = { id: "sky", name: "空", pinned: false, count: 0 };

const renderFilter = (selected: TagSelection, untagged: number) => {
  const pick = mock((_condition: TagCondition) => undefined);
  const clear = mock(() => undefined);
  const allRef = createRef<HTMLButtonElement>();

  renderWithI18n(
    <TagFilter
      tags={[SEA, SKY]}
      selected={selected}
      total={2 + untagged}
      untagged={untagged}
      countLabel={(count) => `${String(count)}件`}
      onPick={pick}
      onClear={clear}
      allRef={allRef}
    />,
    "ja",
  );

  return { pick, clear };
};

test("タグ無しは0件でも出し、0件のタグは選んでいなければ出さない", () => {
  renderFilter(undefined, 0);

  expect(
    screen.getByRole("button", { name: "タグ無し", description: "0件" }),
  ).toBeDefined();
  expect(screen.getByRole("button", { name: "海" })).toBeDefined();
  expect(screen.queryByRole("button", { name: "空" })).toBeNull();
});

test("タグの付いていない件数があれば、タグ無しを件数と一緒に出す", () => {
  renderFilter(undefined, 3);

  expect(
    screen.getByRole("button", { name: "タグ無し", description: "3件" }),
  ).toBeDefined();
});

test("タグとタグ無しを押すとその条件を選び直し、「すべて」を押すと絞り込みを解除する", async () => {
  const user = userEvent.setup();
  const { pick, clear } = renderFilter(["sea"], 3);

  await user.click(screen.getByRole("button", { name: "海", pressed: true }));
  await user.click(screen.getByRole("button", { name: "タグ無し" }));

  expect(pick.mock.calls).toEqual([
    [{ _tag: "Tag", id: "sea" }],
    [{ _tag: "Untagged" }],
  ]);
  expect(clear).not.toHaveBeenCalled();

  await user.click(screen.getByRole("button", { name: "すべて" }));

  expect(clear).toHaveBeenCalledTimes(1);
  expect(pick).toHaveBeenCalledTimes(2);
});

test("0件のタグは、選んでいる間だけ出し、選択を外すと focus を「すべて」に戻す", async () => {
  const user = userEvent.setup();
  const { pick } = renderFilter(["sky"], 0);

  await user.click(screen.getByRole("button", { name: "空", pressed: true }));

  expect(pick).toHaveBeenCalledWith({ _tag: "Tag", id: "sky" });
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "すべて" }),
  );
});
