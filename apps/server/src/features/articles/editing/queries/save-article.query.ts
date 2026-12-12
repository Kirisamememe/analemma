import { eq, sql } from "drizzle-orm";

import { article } from "@/db/schema/article";
import type { ArticleRow } from "@/features/articles/queries/articles.query";
import type { DatabaseExecutor } from "@/platform/database";

/** 保存する記事の値。 */
export type ArticleSave = Pick<
  ArticleRow,
  "slug" | "title" | "datetime" | "coverImageId" | "summary" | "body"
> & {
  /** 書き換える記事の ID か、新しい記事を表す undefined。 */
  readonly id: string | undefined;
  /** 保存した日時。 */
  readonly now: Date;
};

type ExistingArticleSave = ArticleSave & {
  /** 書き換える記事の ID。 */
  readonly id: string;
};

const insertArticle = async (
  db: DatabaseExecutor,
  { body, coverImageId, datetime, now, slug, summary, title }: ArticleSave,
): Promise<ArticleRow> => {
  const [row] = await db
    .insert(article)
    .values({
      slug,
      title,
      datetime,
      coverImageId,
      summary,
      body,
      status: "draft",
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  if (row === undefined) {
    throw new Error("記事の行を足せなかった");
  }

  return row;
};

const updateArticle = async (
  db: DatabaseExecutor,
  {
    body,
    coverImageId,
    datetime,
    id,
    now,
    slug,
    summary,
    title,
  }: ExistingArticleSave,
): Promise<ArticleRow> => {
  const advancedAt = sql`greatest(${now}::timestamptz, ${article.updatedAt} + interval '1 millisecond')`; // 同じ日時の版が2つあると、前の版を元にした保存を断れない

  const [row] = await db
    .update(article)
    .set({
      slug,
      title,
      datetime,
      coverImageId,
      summary,
      body,
      updatedAt: sql`case
        when ${article.slug} is distinct from ${slug}::text
          or ${article.title} is distinct from ${title}::text
          or ${article.datetime} is distinct from ${datetime}::timestamptz
          or ${article.coverImageId} is distinct from ${coverImageId}::uuid
          or ${article.summary} is distinct from ${summary}::text
          or ${article.body} is distinct from ${body}
        then ${advancedAt}
        else ${article.updatedAt}
      end`,
    })
    .where(eq(article.id, id))
    .returning();

  if (row === undefined) {
    throw new Error("ロックした記事の行を書き換えられなかった");
  }

  return row;
};

/** 記事の内容を書く、ただ1つの関数。 */
export const saveArticle = async (
  db: DatabaseExecutor,
  save: ArticleSave,
): Promise<ArticleRow> =>
  save.id === undefined
    ? insertArticle(db, save)
    : updateArticle(db, { ...save, id: save.id });
