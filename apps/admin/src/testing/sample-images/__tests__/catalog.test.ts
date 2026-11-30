import { expect, test } from "bun:test";
import { glob } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { imageCatalog, sampleImage } from "../catalog";

test("カタログの各URLが、Storybookで配るWebP画像と一対一で対応する", async () => {
  const cwd = fileURLToPath(
    new URL("../../../../sample-images/", import.meta.url),
  );

  const files = await Array.fromAsync(glob("**/*.webp", { cwd }));
  const expected = files.map((file) => `/media/samples/${file}`).toSorted();
  expect(
    imageCatalog.map((image) => image.deliveryImages[0].url).toSorted(),
  ).toEqual(expected);
});

test("横長・縦長の画像を、そのWebPの幅と高さで返す", () => {
  expect(sampleImage("dusk-ridge")).toEqual([
    {
      url: "/media/samples/tag-gallery/dusk-ridge.webp",
      width: 510,
      height: 339,
    },
  ]);
  expect(sampleImage("morning-lake")).toEqual([
    {
      url: "/media/samples/tag-gallery/morning-lake.webp",
      width: 245,
      height: 338,
    },
  ]);
});
