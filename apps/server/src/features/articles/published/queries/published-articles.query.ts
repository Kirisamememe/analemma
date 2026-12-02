import { and, eq } from "drizzle-orm";

import { article } from "@/db/schema/article";
import {
  type ArticleRow,
  matchPublished,
} from "@/features/articles/queries/articles.query";
import type { DatabaseExecutor } from "@/platform/database";

/** slug で、公開している記事の行を引く。 */
export const findPublishedArticle = async (
  db: DatabaseExecutor,
  slug: string,
): Promise<ArticleRow | undefined> => {
  const [row] = await db
    .select()
    .from(article)
    .where(and(eq(article.slug, slug), matchPublished()));

  return row;
};
