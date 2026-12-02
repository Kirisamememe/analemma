import { article } from "@/db/schema/article";
import type { ArticleRow } from "@/features/articles/queries/articles.query";
import type { DatabaseExecutor } from "@/platform/database";

/** 保存する記事の値。 */
export type ArticleSave = {
  /** 書き換える記事の ID か、新しい記事を表す undefined。 */
  readonly id: string | undefined;
  /** slug。 */
  readonly slug: string;
  /** タイトル。 */
  readonly title: string;
  /** 日付(`YYYY-MM-DD`)。 */
  readonly date: string;
  /** カバーの画像の ID か null。 */
  readonly coverImageId: string | null;
  /** 概要か null。 */
  readonly summary: string | null;
  /** 本文(Markdown)。 */
  readonly body: string;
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

/** 記事の内容を書く、ただ1つの関数。 */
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
