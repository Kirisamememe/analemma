import { describe, expect, test } from "bun:test";

import type { ArticleSummary } from "../../queries/articles-query";
import {
  filterAndSortArticles,
  isArticleFiltered,
  matchesArticleTags,
  normalizeArticleFilter,
} from "../article-filter";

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

describe("normalizeArticleFilter", () => {
  test("既定の値と空の絞り込みを省き、タグと状態の並びをそろえる", () => {
    expect(
      normalizeArticleFilter({
        statuses: ["unpublished", "published", "unpublished"],
        tags: [SKY.id.toUpperCase(), SEA.id, SKY.id],
        match: "all",
        order: "published",
      }),
    ).toEqual({
      statuses: ["published", "unpublished"],
      tags: [SEA.id, SKY.id],
      match: "all",
      order: "published",
    });

    expect(normalizeArticleFilter({ statuses: [], tags: [] })).toEqual({});
    expect(normalizeArticleFilter({ tags: "untagged", match: "all" })).toEqual({
      tags: "untagged",
    });
  });
});

describe("isArticleFiltered", () => {
  test("タグか状態を選んでいるときだけ true を返す", () => {
    expect(isArticleFiltered({})).toBe(false);
    expect(isArticleFiltered({ order: "published" })).toBe(false);
    expect(isArticleFiltered({ tags: "untagged" })).toBe(true);
    expect(isArticleFiltered({ statuses: ["unpublished"] })).toBe(true);
  });
});

describe("matchesArticleTags", () => {
  test("未選択・タグ無し・いずれか一致・すべて一致で絞り込む", () => {
    const plain = article("無印");
    const seaOnly = article("海", { tags: [SEA] });
    const both = article("海と空", { tags: [SEA, SKY] });

    expect(matchesArticleTags(plain, {})).toBe(true);
    expect(matchesArticleTags(plain, { tags: [] })).toBe(true);
    expect(matchesArticleTags(plain, { tags: [], match: "all" })).toBe(true);
    expect(matchesArticleTags(plain, { tags: "untagged" })).toBe(true);
    expect(matchesArticleTags(seaOnly, { tags: "untagged" })).toBe(false);
    expect(matchesArticleTags(seaOnly, { tags: [SEA.id, SKY.id] })).toBe(true);
    expect(
      matchesArticleTags(seaOnly, { tags: [SEA.id, SKY.id], match: "all" }),
    ).toBe(false);
    expect(
      matchesArticleTags(both, { tags: [SEA.id, SKY.id], match: "all" }),
    ).toBe(true);
  });
});

describe("filterAndSortArticles", () => {
  test("状態とタグで絞り込み、空配列は未指定として扱い、執筆順では元の並びとオブジェクト参照を保つ", () => {
    const first = article("冬", { status: "published", tags: [SEA] });
    const second = article("秋", { status: "unpublished", tags: [SEA, SKY] });
    const third = article("夏", { status: "published", tags: [SKY] });

    const result = filterAndSortArticles([first, second, third], {
      statuses: ["published"],
      tags: [SEA.id],
    });

    expect(result).toHaveLength(1);
    expect(result[0]).toBe(first);
    expect(
      filterAndSortArticles([first, second, third], {
        statuses: [],
        tags: [],
      }),
    ).toEqual([first, second, third]);
  });

  test("公開順では公開日時の新しい順に並べ、公開したことのない記事を末尾に置く", () => {
    const older = article("古い記事", {
      publishedAt: "2026-01-01T12:00:00Z",
    });

    const never = article("未公開記事", {
      status: "unpublished",
      publishedAt: null,
    });

    const newer = article("新しい記事", {
      publishedAt: "2026-12-01T12:00:00Z",
    });

    const result = filterAndSortArticles([older, never, newer], {
      order: "published",
    });

    expect(result.map(({ title }) => title)).toEqual([
      "新しい記事",
      "古い記事",
      "未公開記事",
    ]);
    expect(result[0]).toBe(newer);
  });
});
