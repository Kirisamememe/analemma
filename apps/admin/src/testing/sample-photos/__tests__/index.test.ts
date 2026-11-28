import { expect, test } from "bun:test";

import { photoCatalog } from "../catalog";
import { paginatedPhotos, SAMPLE_IMAGES } from "../index";

test("ページ送りの見本は、元の12枚の状態を保ち、全種類の写真を使ってから繰り返す", () => {
  const images = paginatedPhotos(96);
  expect(images).toHaveLength(96);
  expect(images.slice(0, SAMPLE_IMAGES.length)).toEqual([...SAMPLE_IMAGES]);

  const urls = images.flatMap(
    (image) => image.deliveryImages?.map(({ url }) => url) ?? [],
  );

  const first = urls.slice(0, photoCatalog.length);
  expect(new Set(first)).toEqual(
    new Set(photoCatalog.map((photo) => photo.deliveryImages[0].url)),
  );
  expect(urls.slice(photoCatalog.length, 2 * photoCatalog.length)).toEqual(
    first,
  );
});
