import { type AnyColumn, type SQL, and, eq, ne, sql } from "drizzle-orm";

import { article, articleTagAssignment } from "@/db/schema/article";
import {
  type TagOrderColumns,
  orderTags,
} from "@/features/tags/queries/tag-order.query";
import type { DatabaseExecutor } from "@/platform/database";

/** 記事の行。 */
export type ArticleRow = typeof article.$inferSelect;

/** 一覧に出す、本文を除いた記事の行。 */
export type ArticleSummaryRow = Omit<ArticleRow, "body">;

/** 公開状態を決める、記事の列。 */
export type PublishState = Pick<ArticleRow, "status">;

const articleCountOf = (id: AnyColumn) =>
  sql<number>`(select count(*) from ${articleTagAssignment} where ${articleTagAssignment.tagId} = ${id})`.mapWith(
    Number,
  );

/** 記事に付いたタグを並べる順。 */
const articleTagOrder = (columns: TagOrderColumns): SQL[] =>
  orderTags(columns, articleCountOf(columns.id));

/** 記事に付けたタグを記事での並び順で読む relation の設定。 */
export const articleTagsRelation = {
  columns: { id: true, name: true },
  orderBy: articleTagOrder,
} as const;

/** 記事を、公開サイトに見せてよいかを決める。 */
export const isPublished = ({ status }: PublishState): boolean =>
  status === "published";

/** 公開サイトに見せてよい記事だけを選ぶ、SQL の条件。 */
export const matchPublished = (
  target: Pick<typeof article, "status"> = article,
): SQL => eq(target.status, "published");

/** 記事の要約の形で返すための、本文を除いた記事の列。 */
export const articleSummaryColumns = {
  id: article.id,
  slug: article.slug,
  title: article.title,
  datetime: article.datetime,
  coverImageId: article.coverImageId,
  summary: article.summary,
  status: article.status,
  publishedAt: article.publishedAt,
  createdAt: article.createdAt,
  updatedAt: article.updatedAt,
};

/** ID で記事の行と、記事での並び順のタグを引く。 */
export const findArticle = (db: DatabaseExecutor, id: string) =>
  db.query.article.findFirst({
    where: { id },
    with: { tags: articleTagsRelation },
  });

/** 指定した記事の、記事での並び順のタグを読む。 */
export const readArticleTags = async (db: DatabaseExecutor, id: string) => {
  const row = await db.query.article.findFirst({
    columns: { id: true },
    where: { id },
    with: { tags: articleTagsRelation },
  });

  return row?.tags ?? [];
};

/** 公開中・非公開の記事が使う slug を、ほかの記事が使っていないかを確かめる値。 */
export type SlugClaim = Pick<ArticleRow, "id"> & {
  /** 確かめる slug。 */
  readonly slug: string;
};

/** ロックした記事の、公開中・非公開にできるかと、保存が元にした内容かを決める列。 */
export type LockedArticle = Pick<
  ArticleRow,
  "id" | "status" | "slug" | "title" | "datetime" | "updatedAt"
>;

/** 記事の行のロックを取り、公開中・非公開にできるかと、保存が元にした内容かを決める列を返す。 */
export const lockArticle = async (
  db: DatabaseExecutor,
  id: string,
): Promise<LockedArticle | undefined> => {
  const [row] = await db
    .select({
      id: article.id,
      status: article.status,
      slug: article.slug,
      title: article.title,
      datetime: article.datetime,
      updatedAt: article.updatedAt,
    })
    .from(article)
    .where(eq(article.id, id))
    .for("update");

  return row;
};

/** slug を、ほかの公開中・非公開の記事が使っているかを返す。 */
export const isSlugTaken = async (
  db: DatabaseExecutor,
  { id, slug }: SlugClaim,
): Promise<boolean> => {
  const rows = await db
    .select({ id: article.id })
    .from(article)
    .where(
      and(
        eq(article.slug, slug),
        ne(article.status, "draft"),
        ne(article.id, id),
      ),
    );

  return rows.length > 0;
};
