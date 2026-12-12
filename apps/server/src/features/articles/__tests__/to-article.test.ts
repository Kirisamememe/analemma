import { expect, test } from "bun:test";

import {
  type ArticleRow,
  isPublished,
} from "@/features/articles/queries/articles.query";
import {
  toArticleDetail,
  toArticleSummary,
  toDraftArticleDetail,
  toListedArticleSummary,
} from "@/features/articles/to-article";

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

test("isPublished は status が published のときだけ true を返すこと", () => {
  expect(isPublished({ status: "draft" })).toBe(false);
  expect(isPublished({ status: "unpublished" })).toBe(false);
  expect(isPublished({ status: "published" })).toBe(true);
});

test("toArticleSummary は本文を除き、公開状態・日時・タグを contract の形にそろえること", () => {
  const draft = toArticleSummary(baseRow, []);

  expect(draft).toEqual({
    id: baseRow.id,
    slug: baseRow.slug,
    title: baseRow.title,
    datetime: "2026-12-01T00:00:00.000Z",
    coverImageId: baseRow.coverImageId,
    summary: baseRow.summary,
    tags: [],
    status: "draft",
    publishedAt: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T01:00:00.000Z",
  });
  expect("body" in draft).toBe(false);

  const publishedAt = new Date("2026-12-01T02:00:00.000Z");

  const published = toArticleSummary(
    { ...baseRow, status: "published", publishedAt },
    sampleTags,
  );

  expect(published.status).toBe("published");
  expect(published.publishedAt).toBe("2026-12-01T02:00:00.000Z");
  expect(published.tags).toEqual(sampleTags);

  const unpublished = toArticleSummary(
    { ...baseRow, status: "unpublished", publishedAt },
    sampleTags,
  );

  expect(unpublished.status).toBe("unpublished");
  expect(unpublished.publishedAt).toBe("2026-12-01T02:00:00.000Z");
});

test("下書きの要約は、slug・タイトル・日時が無ければ null を返すこと", () => {
  expect(
    toArticleSummary(
      { ...baseRow, slug: null, title: null, datetime: null },
      [],
    ),
  ).toMatchObject({ status: "draft", slug: null, title: null, datetime: null });
});

test("公開中・非公開の要約は、下書きの行と、slug・タイトル・日時の無い行を拒むこと", () => {
  const listed = {
    ...baseRow,
    status: "unpublished" as const,
    publishedAt: null,
  };

  expect(toListedArticleSummary(listed, []).status).toBe("unpublished");

  for (const row of [
    baseRow,
    { ...listed, slug: null },
    { ...listed, title: null },
    { ...listed, datetime: null },
  ]) {
    expect(() => toListedArticleSummary(row, [])).toThrow();
  }
});

test("toArticleDetail は本文とタグを含む記事の形を返すこと", () => {
  const detail = toArticleDetail(baseRow, sampleTags);

  expect(detail).toEqual({
    ...toArticleSummary(baseRow, sampleTags),
    body: baseRow.body,
  });
});

test("toDraftArticleDetail は下書きを本文とタグを含む形で返し、下書きでない行を拒むこと", () => {
  const incomplete = { ...baseRow, slug: null, title: null, datetime: null };

  expect(toDraftArticleDetail(incomplete, sampleTags)).toMatchObject({
    status: "draft",
    slug: null,
    title: null,
    datetime: null,
    tags: sampleTags,
    body: baseRow.body,
  });

  for (const status of ["published", "unpublished"] as const) {
    expect(() => toDraftArticleDetail({ ...baseRow, status }, [])).toThrow();
  }
});
