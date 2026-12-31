import { describe, expect, test } from "bun:test";

import { toPublishedArticle } from "@/features/articles/published/to-published-article";
import type { ArticleRow } from "@/features/articles/queries/articles.query";
import type { ImageRow } from "@/features/images/queries/images.query";

const PUBLISHED_AT = new Date("2026-12-01T00:00:00.000Z");
const UPDATED_AT = new Date("2026-12-02T00:00:00.000Z");
const ORIGIN = "https://cms.example.test";

const COVER_ID = "019b0000-0000-7000-8000-000000000001";
const BODY_ID = "019b0000-0000-7000-8000-000000000002";
const MISSING_ID = "019b0000-0000-7000-8000-000000000003";

const articleRow = (change: Partial<ArticleRow> = {}): ArticleRow => ({
  id: "019b0000-0000-7000-8000-000000000099",
  slug: "winter-walk",
  title: "冬の散歩",
  datetime: PUBLISHED_AT,
  coverImageId: null,
  summary: "朝の光",
  body: `本文\n\n::image{#${BODY_ID}}`,
  status: "published",
  publishedAt: PUBLISHED_AT,
  createdAt: PUBLISHED_AT,
  updatedAt: UPDATED_AT,
  ...change,
});

const imageRow = (id: string, title: string): ImageRow => ({
  id,
  title,
  description: null,
  alt: title,
  takenAt: null,
  takenAtOffsetMinutes: null,
  camera: null,
  lens: null,
  focalLength: null,
  fNumber: null,
  exposureTime: null,
  iso: null,
  status: "published",
  publishedAt: PUBLISHED_AT,
  createdAt: PUBLISHED_AT,
  updatedAt: PUBLISHED_AT,
});

describe("toPublishedArticle", () => {
  test("カバーが null なら null を返し、本文に使う画像だけを公開中の画像として返すこと", () => {
    const bodyImage = imageRow(BODY_ID, "雪道");
    const upperBodyId = BODY_ID.toUpperCase();

    const result = toPublishedArticle(articleRow(), {
      bodyImageIds: [upperBodyId, MISSING_ID],
      images: [
        {
          image: bodyImage,
          deliveryImage: {
            imageId: BODY_ID,
            width: 1280,
            height: 640,
            fileKey: `${BODY_ID}-1280.avif`,
          },
        },
        {
          image: bodyImage,
          deliveryImage: {
            imageId: BODY_ID,
            width: 640,
            height: 320,
            fileKey: `${BODY_ID}-640.avif`,
          },
        },
      ],
      listedIn: new Map(),
      origin: ORIGIN,
    });

    expect(result).toEqual({
      slug: "winter-walk",
      title: "冬の散歩",
      datetime: PUBLISHED_AT.toISOString(),
      cover: null,
      summary: "朝の光",
      listedIn: [],
      body: `本文\n\n::image{#${BODY_ID}}`,
      images: {
        [upperBodyId]: {
          id: BODY_ID,
          title: "雪道",
          description: null,
          alt: "雪道",
          takenAt: null,
          takenAtOffset: null,
          camera: null,
          lens: null,
          focalLength: null,
          fNumber: null,
          exposureTime: null,
          iso: null,
          deliveryImages: [
            {
              width: 640,
              height: 320,
              url: `${ORIGIN}/media/${BODY_ID}/640.avif`,
            },
            {
              width: 1280,
              height: 640,
              url: `${ORIGIN}/media/${BODY_ID}/1280.avif`,
            },
          ],
        },
      },
      missingImage: {
        url: `${ORIGIN}/media/missing-image.svg`,
        width: 1200,
        height: 800,
      },
      publishedAt: PUBLISHED_AT.toISOString(),
      updatedAt: UPDATED_AT.toISOString(),
    });
  });

  test("公開中のカバーの画像が取れれば available: true で返し、本文で使っていなければ images に入れないこと", () => {
    const coverImage = imageRow(COVER_ID, "表紙");

    const available = toPublishedArticle(
      articleRow({ coverImageId: COVER_ID, body: "画像なし" }),
      {
        bodyImageIds: [],
        images: [{ image: coverImage, deliveryImage: null }],
        listedIn: new Map(),
        origin: ORIGIN,
      },
    );

    expect(available.cover).toEqual({
      available: true,
      image: {
        id: COVER_ID,
        title: "表紙",
        description: null,
        alt: "表紙",
        takenAt: null,
        takenAtOffset: null,
        camera: null,
        lens: null,
        focalLength: null,
        fNumber: null,
        exposureTime: null,
        iso: null,
        deliveryImages: [],
      },
    });
    expect(available.images).toEqual({});

    const unavailable = toPublishedArticle(
      articleRow({ coverImageId: MISSING_ID, body: "画像なし" }),
      { bodyImageIds: [], images: [], listedIn: new Map(), origin: ORIGIN },
    );

    expect(unavailable.cover).toEqual({ available: false });
  });

  test("公開していない記事を渡すと想定外の失敗として投げること", () => {
    for (const invalid of [
      articleRow({ status: "draft", publishedAt: null }),
      articleRow({ status: "unpublished", publishedAt: PUBLISHED_AT }),
      articleRow({ status: "published", publishedAt: null }),
    ]) {
      expect(() =>
        toPublishedArticle(invalid, {
          bodyImageIds: [],
          images: [],
          listedIn: new Map(),
          origin: ORIGIN,
        }),
      ).toThrow("公開していない記事を公開 API で返そうとした");
    }
  });
});
