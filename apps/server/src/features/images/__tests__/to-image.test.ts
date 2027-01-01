import { describe, expect, test } from "bun:test";

import type { ImageRow } from "@/features/images/queries/images.query";
import {
  toAdminImage,
  toPublishedImage,
  toPublishedImagesById,
} from "@/features/images/to-image";

const CREATED_AT = new Date("2026-01-01T00:00:00.000Z");

const row = (change: Partial<ImageRow> = {}): ImageRow => ({
  id: "019b0000-0000-7000-8000-000000000000",
  title: null,
  description: null,
  alt: null,
  takenAt: null,
  takenAtOffsetMinutes: null,
  camera: null,
  lens: null,
  focalLength: null,
  fNumber: null,
  exposureTime: null,
  iso: null,
  status: "unpublished",
  publishedAt: null,
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
  ...change,
});

describe("toAdminImage", () => {
  test("撮影した日時を、UTC オフセットを含まない ISO 8601 の形で返すこと", () => {
    expect(
      toAdminImage(row({ takenAt: "2025-05-01 14:03:27" }), undefined).takenAt,
    ).toBe("2025-05-01T14:03:27");
    expect(
      toAdminImage(row({ takenAt: "2025-05-01 14:03:27.25" }), undefined)
        .takenAt,
    ).toBe("2025-05-01T14:03:27.25");
  });

  test.each([
    [540, "+09:00"],
    [0, "+00:00"],
    [-210, "-03:30"],
    [345, "+05:45"],
    [-1080, "-18:00"],
  ])("UTC オフセットの %i 分を %s の形で返すこと", (minutes, offset) => {
    expect(
      toAdminImage(
        row({ takenAt: "2025-05-01 14:03:27", takenAtOffsetMinutes: minutes }),
        undefined,
      ).takenAtOffset,
    ).toBe(offset);
  });

  test("分からない撮影の情報は null のまま返し、公開した日時が無ければ公開していないと返すこと", () => {
    expect(toAdminImage(row(), undefined)).toEqual({
      id: "019b0000-0000-7000-8000-000000000000",
      title: null,
      description: null,
      alt: null,
      takenAt: null,
      takenAtOffset: null,
      camera: null,
      lens: null,
      focalLength: null,
      fNumber: null,
      exposureTime: null,
      iso: null,
      status: "unpublished",
      publishedAt: null,
      createdAt: CREATED_AT.toISOString(),
      updatedAt: CREATED_AT.toISOString(),
      deliveryImages: [],
      tags: [],
    });
  });

  test("配信用の画像を幅の昇順に並べ、画像の ID と幅から URL を作ること", () => {
    const imageId = "019b0000-0000-7000-8000-000000000000";

    expect(
      toAdminImage(row(), {
        tags: [],
        deliveryImages: [
          { imageId, width: 1707, height: 2560, fileKey: "a.avif" },
          { imageId, width: 640, height: 960, fileKey: "b.avif" },
          { imageId, width: 1280, height: 1920, fileKey: "c.avif" },
        ],
      }).deliveryImages,
    ).toEqual([
      { width: 640, height: 960, url: `/media/${imageId}/640.avif` },
      { width: 1280, height: 1920, url: `/media/${imageId}/1280.avif` },
      { width: 1707, height: 2560, url: `/media/${imageId}/1707.avif` },
    ]);
  });
});

test("配信用の画像が無い公開中の画像も返し、幅が複数あれば絶対 URL を幅の昇順で返すこと", () => {
  const image = row({ status: "published", publishedAt: CREATED_AT });
  const origin = "https://cms.example.test:8443";
  expect(
    toPublishedImage([{ image, deliveryImage: null }], origin)?.deliveryImages,
  ).toEqual([]);

  const deliveries = [1280, 640].map((width) => ({
    image,
    deliveryImage: {
      imageId: image.id,
      fileKey: "photo.avif",
      width,
      height: width / 2,
    },
  }));

  expect(toPublishedImage(deliveries, origin)?.deliveryImages).toEqual([
    { width: 640, height: 320, url: `${origin}/media/${image.id}/640.avif` },
    { width: 1280, height: 640, url: `${origin}/media/${image.id}/1280.avif` },
  ]);
});

test("公開していない画像は publishedAt があっても undefined を返すこと", () => {
  const origin = "https://cms.example.test:8443";

  for (const status of [
    "unpublished",
    "processing",
    "unreadable",
    "interrupted",
  ] as const) {
    const image = row({ status, publishedAt: CREATED_AT });

    expect(
      toPublishedImage([{ image, deliveryImage: null }], origin),
    ).toBeUndefined();
  }
});

const publishedRow = (id: string) =>
  row({ id, status: "published", publishedAt: CREATED_AT });

const deliveryRow = (imageId: string, width: number) => ({
  imageId,
  fileKey: `${imageId}-${width}.avif`,
  width,
  height: width / 2,
});

describe("toPublishedImagesById", () => {
  const origin = "https://cms.example.test:8443";
  const FIRST_ID = "019b0000-0000-7000-8000-000000000001";
  const SECOND_ID = "019b0000-0000-7000-8000-000000000002";
  const UNPUBLISHED_ID = "019b0000-0000-7000-8000-000000000003";

  test("画像の ID ごとに配信用の画像をまとめ、行が交ざっていても画像ごとに幅の昇順で返すこと", () => {
    const first = publishedRow(FIRST_ID);
    const second = publishedRow(SECOND_ID);

    const imageById = toPublishedImagesById(
      [
        { image: first, deliveryImage: deliveryRow(FIRST_ID, 1280) },
        { image: second, deliveryImage: null },
        { image: first, deliveryImage: deliveryRow(FIRST_ID, 640) },
      ],
      origin,
    );

    expect([...imageById.keys()]).toEqual([FIRST_ID, SECOND_ID]);
    expect(imageById.get(FIRST_ID)?.deliveryImages).toEqual([
      { width: 640, height: 320, url: `${origin}/media/${FIRST_ID}/640.avif` },
      {
        width: 1280,
        height: 640,
        url: `${origin}/media/${FIRST_ID}/1280.avif`,
      },
    ]);
    expect(imageById.get(SECOND_ID)?.deliveryImages).toEqual([]);
  });

  test("公開していない画像は結果に含めないこと", () => {
    const imageById = toPublishedImagesById(
      [
        { image: publishedRow(FIRST_ID), deliveryImage: null },
        {
          image: row({ id: UNPUBLISHED_ID, publishedAt: CREATED_AT }),
          deliveryImage: deliveryRow(UNPUBLISHED_ID, 640),
        },
      ],
      origin,
    );

    expect([...imageById.keys()]).toEqual([FIRST_ID]);
  });
});
