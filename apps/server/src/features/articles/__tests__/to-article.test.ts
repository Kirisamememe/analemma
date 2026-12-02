import { expect, test } from "bun:test";

import {
  type ArticleRow,
  isPublished,
} from "@/features/articles/queries/articles.query";
import {
  toArticleDetail,
  toArticleSummary,
} from "@/features/articles/to-article";

const baseRow: ArticleRow = {
  id: "019b0000-0000-7000-8000-000000000010",
  slug: "sample-article",
  title: "見本の記事",
  date: "2026-12-01",
  coverImageId: "019b0000-0000-7000-8000-000000000011",
  summary: "見本の概要",
  body: "# 見出し\n\n本文",
  publishedAt: null,
  createdAt: new Date("2026-12-01T00:00:00.000Z"),
  updatedAt: new Date("2026-12-01T01:00:00.000Z"),
};

test("isPublished は publishedAt の有無で公開状態を判定すること", () => {
  expect(isPublished({ publishedAt: null })).toBe(false);
  expect(
    isPublished({ publishedAt: new Date("2026-12-01T02:00:00.000Z") }),
  ).toBe(true);
});

test("toArticleSummary は本文を除き、公開状態と日時を contract の形にそろえること", () => {
  const unpublished = toArticleSummary(baseRow);

  expect(unpublished).toEqual({
    id: baseRow.id,
    slug: baseRow.slug,
    title: baseRow.title,
    date: baseRow.date,
    coverImageId: baseRow.coverImageId,
    summary: baseRow.summary,
    published: false,
    publishedAt: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T01:00:00.000Z",
  });
  expect("body" in unpublished).toBe(false);

  const publishedAt = new Date("2026-12-01T02:00:00.000Z");
  const published = toArticleSummary({ ...baseRow, publishedAt });

  expect(published.published).toBe(true);
  expect(published.publishedAt).toBe("2026-12-01T02:00:00.000Z");
});

test("toArticleDetail は本文を含む記事の形を返すこと", () => {
  const detail = toArticleDetail(baseRow);

  expect(detail).toEqual({
    ...toArticleSummary(baseRow),
    body: baseRow.body,
  });
});
