import { listArticles as listArticleRows } from "@/features/articles/queries/articles.query";
import { toArticleSummary } from "@/features/articles/to-article";
import { adminProcedures } from "@/procedures";

/** 記事の一覧を日付の新しい順で返す procedure。 */
export const listArticles = adminProcedures.articles.list.handler(
  async ({ context, input }) => ({
    articles: (await listArticleRows(context.db, input)).map((row) =>
      toArticleSummary(row),
    ),
  }),
);
