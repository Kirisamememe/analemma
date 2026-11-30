import {
  SAMPLE_TAGS,
  photoCatalog,
  sampleScene,
  type SamplePhotoName,
} from "./catalog";

import type { FakeImageSeed } from "@/testing/fake-routes/create-image-routes";

export { samplePhoto, type SamplePhotoName } from "./catalog";

const photo = (
  name: SamplePhotoName,
  seed: FakeImageSeed = {},
): FakeImageSeed => {
  const { tags, deliveryImages } = sampleScene(name);
  return { ...seed, tags, deliveryImages };
};

/** 一覧とビューアの story に置く、12枚の画像(新しく足した順)。 */
export const SAMPLE_IMAGES: readonly FakeImageSeed[] = [
  photo("dusk-ridge", {
    title: "夕暮れの稜線",
    description:
      "五月の連休、峠から西の稜線を見た。陽が落ちる直前の十分ほど、山の重なりが一枚ずつ色を変えていった。",
    alt: "夕日の残る空の下に、山並みが二重に重なる",
    takenAt: "2025-05-01T18:42:07",
    takenAtOffset: "+09:00",
    camera: "FUJIFILM X-T5",
    lens: "XF16-55mmF2.8 R LM WR",
    focalLength: 35,
    fNumber: 8,
    exposureTime: 0.004,
    iso: 200,
  }),
  photo("morning-lake", { takenAt: "2025-04-28T06:10:00" }),
  photo("night-harbor", {
    title: "港の灯り",
    takenAt: "2025-01-03T21:04:00",
    published: false,
  }),
  photo("snow-path", { title: "雪の参道", takenAt: "2025-02-11T09:30:00" }),
  photo("dunes"),
  photo("sea-mist", {
    title: "海霧のパノラマ",
    takenAt: "2024-11-30T07:12:00",
  }),
  photo("blossom", {
    title: "Sakura at Kiyosumi-shirakawa, early morning",
    takenAt: "2024-04-02T05:55:00",
    published: false,
  }),
  { title: "変換を待っている画像", takenAt: "2024-03-18T15:00:00" },
  photo("rain-alley", { title: "細い路地", takenAt: "2024-03-17T16:20:00" }),
  photo("evening-hut", { title: "残照", takenAt: "2023-12-31T16:41:00" }),
  photo("river-bridge", { title: "川面", takenAt: "2023-12-30T08:00:00" }),
  photo("harbor-boats", { takenAt: "2023-12-29T22:15:00" }),
];

/** 一覧・画像の追加・ビューアで共有する画像とタグ。 */
export const sampleImageLibrary = { tags: SAMPLE_TAGS, images: SAMPLE_IMAGES };

/** 複数ページにわたる一覧に、カタログを順に並べた画像を置く。 */
export const paginatedPhotos = (count: number): FakeImageSeed[] => {
  const used = new Set(
    SAMPLE_IMAGES.flatMap(
      (image) => image.deliveryImages?.map(({ url }) => url) ?? [],
    ),
  );

  const remaining = photoCatalog
    .filter(({ deliveryImages }) => !used.has(deliveryImages[0].url))
    .map(({ title, tags, deliveryImages }) => ({
      title,
      tags,
      deliveryImages,
    }));

  const cycle = [...SAMPLE_IMAGES, ...remaining];

  return Array.from({ length: Math.ceil(count / cycle.length) }, () => cycle)
    .flat()
    .slice(0, count);
};
