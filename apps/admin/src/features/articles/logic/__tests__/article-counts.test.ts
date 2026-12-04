import { describe, expect, test } from "bun:test";

import type { ArticleSummary } from "../../queries/articles-query";
import { countArticleConditions, countArticleTags } from "../article-counts";

const SEA = { id: "019d0000-0000-7000-8000-00000000000a", name: "海" };
const SKY = { id: "019d0000-0000-7000-8000-00000000000b", name: "空" };

const article = (
  title: string,
  values: Partial<ArticleSummary> = {},
): ArticleSummary => ({
  id: title,
  slug: title,
  title,
  datetime: "2026-06-01T12:00:00Z",
  coverImageId: null,
  summary: null,
  tags: [],
  status: "published",
  publishedAt: values.datetime ?? "2026-06-01T12:00:00Z",
  createdAt: "2026-06-01T12:00:00Z",
  updatedAt: "2026-06-01T12:00:00Z",
  cover: null,
  ...values,
});

const ARTICLES = [
  article("海と空", { status: "published", tags: [SEA, SKY] }),
  article("海だけ", { status: "unpublished", tags: [SEA] }),
  article("タグ無し", { status: "published", tags: [] }),
];

describe("countArticleTags", () => {
  test("全件・タグ無し・タグごとの件数を数える", () => {
    const counts = countArticleTags(ARTICLES);

    expect(counts.total).toBe(3);
    expect(counts.untagged).toBe(1);
    expect(counts.byTag.get(SEA.id)).toBe(2);
    expect(counts.byTag.get(SKY.id)).toBe(1);
  });
});

describe("countArticleConditions", () => {
  test("選んだタグの条件で状態ごとの件数と一致条件ごとの件数を数える", () => {
    expect(
      countArticleConditions(ARTICLES, { tags: [SEA.id, SKY.id] }),
    ).toEqual({
      byMatch: { any: 2, all: 1 },
      byStatus: { published: 1, unpublished: 1 },
    });

    expect(
      countArticleConditions(ARTICLES, {
        tags: [SEA.id, SKY.id],
        match: "all",
      }),
    ).toEqual({
      byMatch: { any: 2, all: 1 },
      byStatus: { published: 1, unpublished: 0 },
    });

    expect(countArticleConditions(ARTICLES, { tags: "untagged" })).toEqual({
      byMatch: { any: 1, all: 1 },
      byStatus: { published: 1, unpublished: 0 },
    });

    expect(
      countArticleConditions(ARTICLES, {
        tags: [SEA.id, SKY.id],
        statuses: ["unpublished"],
      }),
    ).toEqual({
      byMatch: { any: 1, all: 0 },
      byStatus: { published: 1, unpublished: 1 },
    });
  });
});
