import { and, eq, ne, sql } from "drizzle-orm";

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

type ExistingArticleSave = ArticleSave & {
  /** 書き換える記事の ID。 */
  readonly id: string;
};

const SLUG_TAKEN: SlugTaken = { _tag: "SlugTaken" };

/** 記事の行のロックを取り、その ID を返す。 */
export const lockArticle = async (
  db: DatabaseExecutor,
  id: string,
): Promise<Pick<ArticleRow, "id"> | undefined> => {
  const [row] = await db
    .select({ id: article.id })
    .from(article)
    .where(eq(article.id, id))
    .for("update");

  return row;
};

const isSlugTaken = async (
  db: DatabaseExecutor,
  { id, slug }: ArticleSave,
): Promise<boolean> => {
  const rows = await db
    .select({ id: article.id })
    .from(article)
    .where(
      id === undefined
        ? eq(article.slug, slug)
        : and(eq(article.slug, slug), ne(article.id, id)),
    );

  return rows.length > 0;
};

const insertArticle = async (
  db: DatabaseExecutor,
  { body, coverImageId, datetime, now, slug, summary, title }: ArticleSave,
): Promise<ArticleRow | undefined> => {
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
    .onConflictDoNothing({ target: article.slug })
    .returning();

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
        when ${article.slug} is distinct from ${slug}
          or ${article.title} is distinct from ${title}
          or ${article.datetime} is distinct from ${datetime}::timestamptz
          or ${article.coverImageId} is distinct from ${coverImageId}::uuid
          or ${article.summary} is distinct from ${summary}::text
          or ${article.body} is distinct from ${body}
        then ${now}::timestamptz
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
): Promise<SavedArticle | SlugTaken> => {
  if (await isSlugTaken(db, save)) {
    return SLUG_TAKEN;
  }

  if (save.id !== undefined) {
    return {
      _tag: "Saved",
      row: await updateArticle(db, { ...save, id: save.id }),
    };
  }

  const row = await insertArticle(db, save);

  return row === undefined ? SLUG_TAKEN : { _tag: "Saved", row };
};
