import type { ContractOutputs } from "@analemma/contract";

import {
  type ArticleRow,
  type ArticleSummaryRow,
  isPublished,
} from "@/features/articles/queries/articles.query";

type ArticleOutputs = ContractOutputs["admin"]["articles"];

/** 管理画面に返す、記事の一覧の1件。 */
export type ArticleSummary = ArticleOutputs["list"]["articles"][number];

/** 管理画面に返す、本文を含む記事。 */
export type ArticleDetail = ArticleOutputs["get"];

/** 記事の行を、一覧の1件の形にする。 */
export const toArticleSummary = (
  row: ArticleSummaryRow,
  tags: ArticleSummary["tags"] = [],
): ArticleSummary => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  date: row.date,
  coverImageId: row.coverImageId,
  summary: row.summary,
  tags,
  published: isPublished(row),
  publishedAt: row.publishedAt?.toISOString() ?? null,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});

/** 記事の行を、本文を含む形にする。 */
export const toArticleDetail = (
  row: ArticleRow,
  tags: ArticleDetail["tags"] = [],
): ArticleDetail => ({
  ...toArticleSummary(row, tags),
  body: row.body,
});
