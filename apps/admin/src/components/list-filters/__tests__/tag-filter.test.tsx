import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, mock, test } from "bun:test";
import { createRef } from "react";

import type { TagSelection } from "../logic/tag-selection";
import { TagFilter } from "../tag-filter";

import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

const SEA = { id: "sea", name: "海", pinned: true, count: 2 };

const renderFilter = (selected: TagSelection, untagged: number) => {
  const pick = mock((_id: string) => undefined);
  const allRef = createRef<HTMLButtonElement>();

  renderWithI18n(
    <TagFilter
      tags={[SEA]}
      selected={selected}
      total={2 + untagged}
      untagged={untagged}
      countLabel={(count) => `${String(count)}件`}
      onPick={pick}
      onClear={() => undefined}
      allRef={allRef}
    />,
    "ja",
  );

  return pick;
};

test("タグの付いていない記事が無ければ、タグ無しを出さない", () => {
  renderFilter(undefined, 0);

  expect(screen.queryByRole("button", { name: "タグ無し" })).toBeNull();
  expect(screen.getByRole("button", { name: "海" })).toBeDefined();
});

test("タグの付いていない記事があれば、タグ無しを件数と一緒に出す", () => {
  renderFilter(undefined, 3);

  expect(
    screen.getByRole("button", { name: "タグ無し", description: "3件" }),
  ).toBeDefined();
});

test("0件のタグ無しは、選んでいる間だけ出し、選択を外すと focus を「すべて」に戻す", async () => {
  const user = userEvent.setup();
  const pick = renderFilter("untagged", 0);

  await user.click(
    screen.getByRole("button", { name: "タグ無し", pressed: true }),
  );

  expect(pick).toHaveBeenCalledWith("untagged");
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "すべて" }),
  );
});
