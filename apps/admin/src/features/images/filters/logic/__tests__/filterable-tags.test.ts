import { expect, test } from "bun:test";

import { filterableTags } from "@/features/images/filters/logic/filterable-tags";

const tag = (name: string, imageCount: number) => ({
  id: crypto.randomUUID(),
  name,
  pinned: false,
  imageCount,
  thumbnailUrls: [],
});

test("画像が付いていないタグは、選んでいる間だけ server の順のまま残す", () => {
  const sea = tag("海", 2);
  const sky = tag("空", 0);
  const moon = tag("月", 1);
  const tags = [sea, sky, moon];

  expect(filterableTags(tags, [])).toEqual([sea, moon]);
  expect(filterableTags(tags, [sky.id])).toEqual(tags);
});
