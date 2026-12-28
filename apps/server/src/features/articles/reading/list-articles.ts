import {
  listArticleRows,
  listDraftRows,
  readCoverImages,
} from "@/features/articles/reading/queries/article-list.query";
import {
  toArticleDraft,
  toArticleListItem,
} from "@/features/articles/reading/to-article-list";
import { adminProcedures } from "@/procedures";

/** 公開中・非公開の記事を日時の新しい順で、下書きを更新日時の新しい順で、カバー付きで返す procedure。 */
export const listArticles = adminProcedures.articles.list.handler(
  async ({ input, context }) => {
    const { articles, drafts, covers } = await context.db.transaction(
      async (tx) => {
        const articleRows = await listArticleRows(tx);

        const draftRows =
          input.excludesDrafts === true ? [] : await listDraftRows(tx);

        return {
          articles: articleRows,
          drafts: draftRows,
          covers: await readCoverImages(
            tx,
            [...articleRows, ...draftRows].map(
              ({ coverImageId }) => coverImageId,
            ),
          ),
        };
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );

    return {
      articles: articles.map((row) =>
        toArticleListItem(row, { tags: row.tags, covers }),
      ),
      drafts: drafts.map((row) =>
        toArticleDraft(row, { tags: row.tags, covers }),
      ),
    };
  },
);
