import { describe, expect, test } from "bun:test";

import type { ArticleSummary } from "../../queries/articles-query";
import {
  countArticleConditions,
  countArticleTags,
  sortArticleTags,
} from "../article-counts";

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

describe("sortArticleTags", () => {
  test("固定タグは元の順のまま前に保ち、普通のタグは記事の件数降順・同数は ID 昇順に並べる", () => {
    const pinnedLater = {
      id: "019d0000-0000-7000-8000-000000000002",
      name: "固定2",
      pinned: true,
    };

    const pinnedFirst = {
      id: "019d0000-0000-7000-8000-000000000001",
      name: "固定1",
      pinned: true,
    };

    const few = {
      id: "019d0000-0000-7000-8000-000000000003",
      name: "写真",
      pinned: false,
    };

    const tieB = {
      id: "019d0000-0000-7000-8000-000000000005",
      name: "旅",
      pinned: false,
    };

    const tieA = {
      id: "019d0000-0000-7000-8000-000000000004",
      name: "開発",
      pinned: false,
    };

    const sorted = sortArticleTags(
      [pinnedLater, pinnedFirst, few, tieB, tieA],
      new Map([
        [few.id, 1],
        [tieB.id, 5],
        [tieA.id, 5],
      ]),
    );

    expect(sorted.map(({ name, count }) => ({ name, count }))).toEqual([
      { name: "固定2", count: 0 },
      { name: "固定1", count: 0 },
      { name: "開発", count: 5 },
      { name: "旅", count: 5 },
      { name: "写真", count: 1 },
    ]);
  });
});
