import {
  listDraftRows,
  readCoverImages,
} from "@/features/articles/reading/queries/article-list.query";
import { toArticleDraft } from "@/features/articles/reading/to-article-list";
import { adminProcedures } from "@/procedures";

/** 下書きの記事の一覧を、更新日時の新しい順で返す procedure。 */
export const listDrafts = adminProcedures.articles.drafts.handler(
  async ({ context }) => {
    const snapshot = await context.db.transaction(
      async (tx) => {
        const rows = await listDraftRows(tx);

        const covers = await readCoverImages(
          tx,
          rows.map(({ coverImageId }) => coverImageId),
        );

        return { rows, covers };
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );

    return {
      drafts: snapshot.rows.map((row) =>
        toArticleDraft(row, { tags: row.tags, covers: snapshot.covers }),
      ),
    };
  },
);
