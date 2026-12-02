import { article } from "@/db/schema/article";
import type { ArticleRow } from "@/features/articles/queries/articles.query";
import type { DatabaseExecutor } from "@/platform/database";

/** 新しく保存する記事の値。 */
export type ArticleSave = Pick<
  ArticleRow,
  "slug" | "title" | "date" | "coverImageId" | "summary" | "body"
> & {
  /** 保存した日時。 */
  readonly now: Date;
};

/** 保存した記事の行。 */
export type SavedArticle = {
  /** どの結果か。 */
  readonly _tag: "Saved";
  /** 保存した行。 */
  readonly row: ArticleRow;
};

/** slug が、ほかの記事に使われていること。 */
export type SlugTaken = {
  /** どの結果か。 */
  readonly _tag: "SlugTaken";
};

const SLUG_TAKEN: SlugTaken = { _tag: "SlugTaken" };

/** 新しい記事を保存する。 */
export const saveArticle = async (
  db: DatabaseExecutor,
  { body, coverImageId, date, now, slug, summary, title }: ArticleSave,
): Promise<SavedArticle | SlugTaken> => {
  const [row] = await db
    .insert(article)
    .values({
      slug,
      title,
      date,
      coverImageId,
      summary,
      body,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing({ target: article.slug })
    .returning();

  return row === undefined ? SLUG_TAKEN : { _tag: "Saved", row };
};
