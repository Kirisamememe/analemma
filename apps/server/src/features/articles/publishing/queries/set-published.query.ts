import { eq, sql } from "drizzle-orm";

import { article } from "@/db/schema/article";
import {
  type ArticleSummaryRow,
  articleSummaryColumns,
} from "@/features/articles/queries/articles.query";
import type { DatabaseExecutor } from "@/platform/database";

/** 公開するか非公開に戻すかと、その日時。 */
export type PublishChange = {
  /** 記事の ID。 */
  readonly id: string;
  /** 公開するなら true、非公開に戻すなら false。 */
  readonly published: boolean;
  /** 操作した日時。 */
  readonly now: Date;
};

/** ロックした記事を公開するか非公開に戻し、本文を除いた行を返す。 */
export const setPublished = async (
  db: DatabaseExecutor,
  { id, now, published }: PublishChange,
): Promise<ArticleSummaryRow> => {
  const [row] = await db
    .update(article)
    .set(
      published
        ? {
            status: "published",
            publishedAt: sql`case when ${article.status} = 'published' then coalesce(${article.publishedAt}, ${now}) else ${now} end`,
          }
        : { status: "unpublished" },
    )
    .where(eq(article.id, id))
    .returning(articleSummaryColumns);

  if (row === undefined) {
    throw new Error("ロックした記事の行を書き換えられなかった");
  }

  return row;
};
