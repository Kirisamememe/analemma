import { expect, test } from "bun:test";

import {
  isVanishing,
  shownTags,
} from "@/components/list-filters/logic/shown-tags";

const choice = (name: string, count: number) => ({
  name,
  count,
  selected: false,
});

const picked = (name: string, count: number) => ({
  ...choice(name, count),
  selected: true,
});

test("該当が0件の条件は、選んでいる間だけ、元の並び順のまま残す", () => {
  const sea = choice("海", 2);
  const moon = choice("月", 1);

  expect(shownTags([sea, choice("空", 0), moon])).toEqual([sea, moon]);

  const sky = picked("空", 0);
  expect(shownTags([sea, sky, moon])).toEqual([sea, sky, moon]);
});

test("該当が0件の選択中の条件だけが、選択を外すと絞り込みから消える", () => {
  expect(isVanishing(picked("海", 2))).toBe(false);
  expect(isVanishing(picked("空", 0))).toBe(true);
  expect(isVanishing(choice("月", 0))).toBe(false);
});
