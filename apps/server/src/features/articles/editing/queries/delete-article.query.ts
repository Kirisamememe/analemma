import { eq } from "drizzle-orm";

import { article } from "@/db/schema/article";
import type { DatabaseExecutor } from "@/platform/database";

/** 記事の行を削除し、削除できたかを返す。 */
export const deleteArticle = async (
  db: DatabaseExecutor,
  id: string,
): Promise<boolean> => {
  const rows = await db
    .delete(article)
    .where(eq(article.id, id))
    .returning({ id: article.id });

  return rows.length > 0;
};
