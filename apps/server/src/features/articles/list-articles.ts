import { listArticles as listArticleRows } from "@/features/articles/queries/articles.query";
import { readArticleRelations } from "@/features/articles/queries/read-article-relations.query";
import { toArticleSummary } from "@/features/articles/to-article";
import { adminProcedures } from "@/procedures";

/** 記事の一覧を日付の新しい順で返す procedure。 */
export const listArticles = adminProcedures.articles.list.handler(
  async ({ context, input }) =>
    context.db.transaction(
      async (tx) => {
        const rows = await listArticleRows(tx, input);

        const tagsByArticle = await readArticleRelations(
          tx,
          rows.map(({ id }) => id),
        );

        return {
          articles: rows.map((row) =>
            toArticleSummary(row, tagsByArticle.get(row.id) ?? []),
          ),
        };
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    ),
);
