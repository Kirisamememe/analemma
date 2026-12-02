import {
  type SQL,
  and,
  count,
  desc,
  eq,
  exists,
  inArray,
  isNotNull,
  not,
  notExists,
} from "drizzle-orm";

import type { ContractInputs } from "@analemma/contract";

import { article, articleTagAssignment } from "@/db/schema/article";
import type { DatabaseExecutor } from "@/platform/database";

type ListInput = ContractInputs["admin"]["articles"]["list"];

/** 記事の行。 */
export type ArticleRow = typeof article.$inferSelect;

/** 一覧に出す、本文を除いた記事の行。 */
export type ArticleSummaryRow = Omit<ArticleRow, "body">;

/** 公開状態を決める、記事の列。 */
export type PublishState = Pick<ArticleRow, "publishedAt">;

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

/** タグの条件に合う記事を選ぶ SQL の条件。 */
export const matchArticleTags = (
  db: DatabaseExecutor,
  { match, tags }: Pick<ListInput, "match" | "tags">,
): SQL | undefined => {
  if (tags === undefined || tags.length === 0) return undefined;

  const assigned = db
    .select({ id: articleTagAssignment.articleId })
    .from(articleTagAssignment);

  const sameArticle = eq(articleTagAssignment.articleId, article.id);

  if (tags === "untagged") return notExists(assigned.where(sameArticle));

  const selected = assigned.where(
    and(sameArticle, inArray(articleTagAssignment.tagId, tags)),
  );

  return match === "all" && tags.length > 1
    ? exists(
        selected
          .groupBy(articleTagAssignment.articleId)
          .having(eq(count(), tags.length)),
      )
    : exists(selected);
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
  input: ListInput,
): Promise<ArticleSummaryRow[]> =>
  db
    .select(articleSummaryColumns)
    .from(article)
    .where(
      and(
        input.published === undefined
          ? undefined
          : input.published
            ? matchPublished()
            : not(matchPublished()),
        matchArticleTags(db, input),
      ),
    )
    .orderBy(desc(article.date), desc(article.id));
