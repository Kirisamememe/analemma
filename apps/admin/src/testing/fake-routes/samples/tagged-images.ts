import type { FakeImageSeed } from "../create-image-routes";

import { photoCatalog, SAMPLE_TAGS } from "@/testing/sample-photos/catalog";

const converting = new Map<string, NonNullable<FakeImageSeed["status"]>>([
  ["tea-fields", "processing"],
  ["rain-alley", "unreadable"],
  ["starlit-road", "interrupted"],
]);

const images = photoCatalog.map(
  ({ name, title, deliveryImages, tags }, index): FakeImageSeed => {
    const status = converting.get(name);

    if (status) return { title, tags, status };

    return {
      title,
      tags,
      published: index % 5 !== 2,
      deliveryImages,
    };
  },
);

/** 一覧、ビューア、タグ管理の間を行き来する story の画像とタグ。 */
export const taggedLibrary = { tags: SAMPLE_TAGS, images };
