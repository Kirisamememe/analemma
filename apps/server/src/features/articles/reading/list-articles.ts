import {
  listArticleRows,
  readCoverImages,
} from "@/features/articles/reading/queries/article-list.query";
import { toArticleListItem } from "@/features/articles/to-article";
import { adminProcedures } from "@/procedures";

/** 下書きを除いた記事の一覧を、カバー付きで指定順に返す procedure。 */
export const listArticles = adminProcedures.articles.list.handler(
  async ({ context, input }) =>
    context.db.transaction(
      async (tx) => {
        const rows = await listArticleRows(tx, input);

        const covers = await readCoverImages(
          tx,
          rows.map(({ coverImageId }) => coverImageId),
        );

        return {
          articles: rows.map((row) =>
            toArticleListItem(row, { tags: row.tags, covers }),
          ),
        };
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    ),
);
