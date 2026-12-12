import { expect, test } from "bun:test";

import { ARTICLE_OPENING_MAX_LENGTH } from "@analemma/contract";

import type { ArticleRow } from "@/features/articles/queries/articles.query";
import {
  toArticleDraft,
  toArticleListItem,
} from "@/features/articles/reading/to-article-list";
import { toListedArticleSummary } from "@/features/articles/to-article";

const baseRow: ArticleRow = {
  id: "019b0000-0000-7000-8000-000000000010",
  slug: "sample-article",
  title: "見本の記事",
  datetime: new Date("2026-12-01T00:00:00.000Z"),
  coverImageId: "019b0000-0000-7000-8000-000000000011",
  summary: "見本の概要",
  body: "# 見出し\n\n本文",
  status: "draft",
  publishedAt: null,
  createdAt: new Date("2026-12-01T00:00:00.000Z"),
  updatedAt: new Date("2026-12-01T01:00:00.000Z"),
};

const sampleTags = [
  { id: "019b0000-0000-7000-8000-000000000020", name: "手記" },
  { id: "019b0000-0000-7000-8000-000000000021", name: "旅行" },
];

test("toArticleListItem はカバーを幅の昇順で付け、画像が無いとき null にし、下書きを拒むこと", () => {
  const coverId = baseRow.coverImageId ?? "";

  const covers = new Map([
    [
      coverId,
      [
        { imageId: coverId, width: 1280, height: 960, fileKey: "large.avif" },
        { imageId: coverId, width: 640, height: 480, fileKey: "small.avif" },
      ],
    ],
  ]);

  const published = {
    ...baseRow,
    status: "published" as const,
    publishedAt: new Date("2026-12-01T02:00:00.000Z"),
  };

  expect(toArticleListItem(published, { tags: sampleTags, covers })).toEqual({
    ...toListedArticleSummary(published, sampleTags),
    cover: {
      id: coverId,
      deliveryImages: [
        { width: 640, height: 480, url: `/media/${coverId}/640.avif` },
        { width: 1280, height: 960, url: `/media/${coverId}/1280.avif` },
      ],
    },
  });

  expect(
    toArticleListItem(published, { tags: sampleTags, covers: new Map() }).cover,
  ).toBeNull();
  expect(() =>
    toArticleListItem(baseRow, { tags: sampleTags, covers }),
  ).toThrow();
});

test("toArticleDraft は下書きのプロパティと本文の書き出しを返し、160文字境界のサロゲートペアを壊さないこと", () => {
  expect(
    toArticleDraft(baseRow, { tags: sampleTags, covers: new Map() }),
  ).toEqual({
    id: baseRow.id,
    title: baseRow.title,
    updatedAt: "2026-12-01T01:00:00.000Z",
    tags: sampleTags,
    cover: null,
    opening: "見出し 本文",
  });

  const longOpening = toArticleDraft(
    { ...baseRow, body: "あ".repeat(ARTICLE_OPENING_MAX_LENGTH + 20) },
    { tags: [], covers: new Map() },
  ).opening;

  expect(longOpening).toBe("あ".repeat(ARTICLE_OPENING_MAX_LENGTH));

  const boundaryOpening = toArticleDraft(
    {
      ...baseRow,
      body: `${"あ".repeat(ARTICLE_OPENING_MAX_LENGTH - 1)}🌅後ろ`,
    },
    { tags: [], covers: new Map() },
  ).opening;

  expect(boundaryOpening).toBe("あ".repeat(ARTICLE_OPENING_MAX_LENGTH - 1));
  expect(boundaryOpening.isWellFormed()).toBe(true);
  expect(boundaryOpening.length).toBeLessThanOrEqual(
    ARTICLE_OPENING_MAX_LENGTH,
  );
});
