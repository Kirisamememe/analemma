import {
  listArticleRows,
  readCoverImages,
} from "@/features/articles/reading/queries/article-list.query";
import { toArticleListItem } from "@/features/articles/reading/to-article-list";
import { adminProcedures } from "@/procedures";

/** 下書きを除いた記事の全件を、カバー付きで日時の新しい順に返す procedure。 */
export const listArticles = adminProcedures.articles.list.handler(
  async ({ context }) => {
    const snapshot = await context.db.transaction(
      async (tx) => {
        const rows = await listArticleRows(tx);

        const covers = await readCoverImages(
          tx,
          rows.map(({ coverImageId }) => coverImageId),
        );

        return { rows, covers };
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );

    return {
      articles: snapshot.rows.map((row) =>
        toArticleListItem(row, { tags: row.tags, covers: snapshot.covers }),
      ),
    };
  },
);
