import { expect, test } from "bun:test";

import { imageCatalog } from "../catalog";
import { paginatedImages, SAMPLE_IMAGES } from "../index";

test("ページ送りの見本は、元の12枚の状態を保ち、全種類の画像を使ってから繰り返す", () => {
  const images = paginatedImages(96);
  expect(images).toHaveLength(96);
  expect(images.slice(0, SAMPLE_IMAGES.length)).toEqual([...SAMPLE_IMAGES]);

  const urls = images.flatMap(
    (image) => image.deliveryImages?.map(({ url }) => url) ?? [],
  );

  const first = urls.slice(0, imageCatalog.length);
  expect(new Set(first)).toEqual(
    new Set(imageCatalog.map((image) => image.deliveryImages[0].url)),
  );
  expect(urls.slice(imageCatalog.length, 2 * imageCatalog.length)).toEqual(
    first,
  );
});
