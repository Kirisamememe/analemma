import { and, eq, inArray, isNotNull } from "drizzle-orm";

import type { PublishedArticleSummary } from "@analemma/contract";

import { articleTagAssignment } from "@/db/schema/article";
import { tag } from "@/db/schema/tag";
import { listPublishedCollectionPages } from "@/features/page-modules/queries/collection-pages.query";
import type { DatabaseExecutor } from "@/platform/database";

/** 記事の ID から引ける、その記事が載っている一覧。 */
export type ListedInByArticle = ReadonlyMap<
  string,
  PublishedArticleSummary["listedIn"]
>;

/** 記事ごとに、記事コレクションの条件にその記事が当てはまる、公開しているページモジュールを、作った順に集める。 */
export const readListedIn = async (
  db: DatabaseExecutor,
  articleIds: readonly string[],
): Promise<ListedInByArticle> => {
  if (articleIds.length === 0) return new Map();

  const pinned = await db
    .select({
      articleId: articleTagAssignment.articleId,
      tagId: articleTagAssignment.tagId,
    })
    .from(articleTagAssignment)
    .innerJoin(tag, eq(tag.id, articleTagAssignment.tagId))
    .where(
      and(
        inArray(articleTagAssignment.articleId, [...articleIds]),
        isNotNull(tag.pinnedPosition),
      ),
    );

  if (pinned.length === 0) return new Map();

  const pages = await listPublishedCollectionPages(db);

  return new Map(
    [...Map.groupBy(pinned, ({ articleId }) => articleId)].map(
      ([articleId, assignments]) => {
        const tagIds = new Set(assignments.map(({ tagId }) => tagId));

        return [
          articleId,
          pages
            .filter((page) => page.tagIds.some((id) => tagIds.has(id)))
            .map(({ kind, slug }) => ({ kind, slug })),
        ];
      },
    ),
  );
};
