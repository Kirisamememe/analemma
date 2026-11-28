import type { FakeImageSeed } from "../create-image-routes";

import { photoCatalog } from "@/testing/sample-photos/catalog";

const tagNames = new Set([
  "山",
  "夕景",
  "水辺",
  "旅",
  "冬",
  "プリント候補",
  ...photoCatalog.flatMap((item) => item.tags),
]);

const tags = [...tagNames].map((name, index) => ({
  id: `019b0001-0000-7000-8000-${String(index + 1).padStart(12, "0")}`,
  name,
}));

const converting = new Map<string, NonNullable<FakeImageSeed["status"]>>([
  ["tea-fields", "processing"],
  ["rain-alley", "unreadable"],
  ["starlit-road", "interrupted"],
]);

const images = photoCatalog.map(
  ({ name, title, deliveryImages, tags: names }, index): FakeImageSeed => {
    const status = converting.get(name);
    const assigned = tags.filter((tag) => names.includes(tag.name));

    if (status) return { title, tags: assigned, status };

    return {
      title,
      tags: assigned,
      published: index % 5 !== 2,
      deliveryImages,
    };
  },
);

/** 一覧、ビューア、タグ管理の間を行き来する story の写真とタグ。 */
export const taggedLibrary = { tags, images };
