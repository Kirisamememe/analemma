import { expect, test } from "bun:test";

import {
  shownTags,
  vanishingTagIds,
} from "@/components/list-filters/logic/shown-tags";

const tag = (name: string, count: number) => ({
  id: crypto.randomUUID(),
  name,
  count,
});

test("何にも付いていないタグは、選んでいる間だけ server の順のまま残す", () => {
  const sea = tag("海", 2);
  const sky = tag("空", 0);
  const moon = tag("月", 1);
  const tags = [sea, sky, moon];

  expect(shownTags(tags, [])).toEqual([sea, moon]);
  expect(shownTags(tags, [sky.id])).toEqual(tags);
});

test("選んでいる、何にも付いていないタグだけが、選択を外すと絞り込みから消える", () => {
  const sea = tag("海", 2);
  const sky = tag("空", 0);
  const moon = tag("月", 0);
  const tags = [sea, sky, moon];

  expect(vanishingTagIds(tags, [])).toEqual(new Set());
  expect(vanishingTagIds(tags, [sea.id, sky.id])).toEqual(new Set([sky.id]));
});
