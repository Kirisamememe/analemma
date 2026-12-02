import { articleTagOrder } from "@/features/tags/queries/tag-order.query";
import type { DatabaseExecutor } from "@/platform/database";

/** 指定した記事の、記事での並び順のタグ。 */
export const readArticleRelations = async (
  db: DatabaseExecutor,
  ids: readonly string[],
) => {
  const rows =
    ids.length === 0
      ? []
      : await db.query.article.findMany({
          columns: { id: true },
          where: { id: { in: [...ids] } },
          with: {
            tags: {
              columns: { id: true, name: true },
              orderBy: (tags) => articleTagOrder(tags),
            },
          },
        });

  return new Map(rows.map((row) => [row.id, row.tags]));
};
