import type { ArticleSummary } from "@/features/articles/queries/articles-query";

/** 記事に付けたタグ。 */
export type ArticleTag = ArticleSummary["tags"][number];

/** 固定タグと普通のタグに分けた、記事のタグ。 */
export type SplitTags = {
  /** 固定タグ(記事に付けた並びのまま)。 */
  readonly pinned: readonly ArticleTag[];
  /** 普通のタグ(記事に付けた並びのまま)。 */
  readonly others: readonly ArticleTag[];
};

/** 記事のタグを、固定タグの ID の集合で、固定タグと普通のタグに分ける。 */
export const splitPinnedTags = (
  tags: readonly ArticleTag[],
  pinnedTagIds: ReadonlySet<string>,
): SplitTags => ({
  pinned: tags.filter(({ id }) => pinnedTagIds.has(id)),
  others: tags.filter(({ id }) => !pinnedTagIds.has(id)),
});
