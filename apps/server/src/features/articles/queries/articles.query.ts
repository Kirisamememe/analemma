import { type SQL, desc, eq, isNotNull, not } from "drizzle-orm";

import type { ContractInputs } from "@analemma/contract";

import { article } from "@/db/schema/article";
import type { DatabaseExecutor } from "@/platform/database";

/** 記事の行。 */
export type ArticleRow = typeof article.$inferSelect;

/** 一覧に出す、本文を除いた記事の行。 */
export type ArticleSummaryRow = Omit<ArticleRow, "body">;

/** 公開状態を決める、記事の列。 */
export type PublishState = {
  /** 公開した日時か null。 */
  readonly publishedAt: Date | null;
};

/** 記事を、公開サイトに見せてよいかを決める。 */
export const isPublished = ({ publishedAt }: PublishState): boolean =>
  publishedAt !== null;

/** 公開サイトに見せてよい記事だけを選ぶ、SQL の条件。 */
export const matchPublished = (): SQL => isNotNull(article.publishedAt);

/** 一覧のために読む、本文を除いた記事の列。 */
export const articleSummaryColumns = {
  id: article.id,
  slug: article.slug,
  title: article.title,
  date: article.date,
  coverImageId: article.coverImageId,
  summary: article.summary,
  publishedAt: article.publishedAt,
  createdAt: article.createdAt,
  updatedAt: article.updatedAt,
};

/** ID で記事の行を引く。 */
export const findArticle = async (
  db: DatabaseExecutor,
  id: string,
): Promise<ArticleRow | undefined> => {
  const [row] = await db.select().from(article).where(eq(article.id, id));

  return row;
};

/** 条件に合う記事を、本文を除いて日付の新しい順に並べる。 */
export const listArticles = async (
  db: DatabaseExecutor,
  { published }: ContractInputs["admin"]["articles"]["list"],
): Promise<ArticleSummaryRow[]> =>
  db
    .select(articleSummaryColumns)
    .from(article)
    .where(
      published === undefined
        ? undefined
        : published
          ? matchPublished()
          : not(matchPublished()),
    )
    .orderBy(desc(article.date), desc(article.id));
