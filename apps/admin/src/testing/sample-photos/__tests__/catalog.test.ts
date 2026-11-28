import { expect, test } from "bun:test";
import { glob } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { photoCatalog, samplePhoto } from "../catalog";

test("カタログの各URLが、Storybookで配るWebP写真と一対一で対応する", async () => {
  const cwd = fileURLToPath(
    new URL("../../../../.storybook/sample-photos/", import.meta.url),
  );

  const files = await Array.fromAsync(glob("**/*.webp", { cwd }));
  const expected = files.map((file) => `/media/samples/${file}`).toSorted();
  expect(
    photoCatalog.map((photo) => photo.deliveryImages[0].url).toSorted(),
  ).toEqual(expected);
});

test("横長・縦長の写真を、そのWebPの幅と高さで返す", () => {
  expect(samplePhoto("dusk-ridge")).toEqual([
    {
      url: "/media/samples/tag-gallery/dusk-ridge.webp",
      width: 510,
      height: 339,
    },
  ]);
  expect(samplePhoto("morning-lake")).toEqual([
    {
      url: "/media/samples/tag-gallery/morning-lake.webp",
      width: 245,
      height: 338,
    },
  ]);
});
