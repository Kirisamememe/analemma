import { and, desc, eq, inArray, isNotNull } from "drizzle-orm";

import { article, articleTagAssignment } from "@/db/schema/article";
import { tag } from "@/db/schema/tag";
import {
  type ArticleRow,
  type ArticleSummaryRow,
  articleSummaryColumns,
  matchPublished,
} from "@/features/articles/queries/articles.query";
import type { DatabaseExecutor } from "@/platform/database";

/** slug で、公開している記事の行を引く。 */
export const findPublishedArticle = async (
  db: DatabaseExecutor,
  slug: string,
): Promise<ArticleRow | undefined> => {
  const [row] = await db
    .select()
    .from(article)
    .where(and(eq(article.slug, slug), matchPublished()));

  return row;
};

/** 記事コレクションの条件のタグと、そのタグで集めた記事の組。 */
export type CollectedArticle = {
  /** 条件のタグの ID。 */
  readonly tagId: string;
  /** 集めた記事の行。 */
  readonly article: ArticleSummaryRow;
};

/** 固定タグごとに、そのタグが付いた公開している記事を、日時の新しい順に並べる(固定していないタグでは集めない)。 */
export const collectPublishedArticles = async (
  db: DatabaseExecutor,
  tagIds: readonly string[],
): Promise<CollectedArticle[]> => {
  if (tagIds.length === 0) return [];

  return db
    .select({ tagId: tag.id, article: articleSummaryColumns })
    .from(articleTagAssignment)
    .innerJoin(tag, eq(tag.id, articleTagAssignment.tagId))
    .innerJoin(article, eq(article.id, articleTagAssignment.articleId))
    .where(
      and(
        inArray(tag.id, [...tagIds]),
        isNotNull(tag.pinnedPosition),
        matchPublished(),
      ),
    )
    .orderBy(desc(article.datetime), desc(article.id));
};
