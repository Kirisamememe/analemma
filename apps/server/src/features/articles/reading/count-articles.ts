import type { ContractOutputs } from "@analemma/contract";

import { countArticlesByStatus } from "@/features/articles/reading/queries/article-list.query";
import { adminProcedures } from "@/procedures";

type Counts = ContractOutputs["admin"]["articles"]["counts"];

const toCounts = (
  rows: Awaited<ReturnType<typeof countArticlesByStatus>>,
  match: "any" | "all",
): Counts => {
  const byStatus = { published: 0, unpublished: 0 };
  const totals = { total: 0, untagged: 0, any: 0, all: 0 };
  let drafts = 0;

  for (const row of rows) {
    if (row.status === "draft") {
      drafts += row.total;
      continue;
    }

    totals.total += row.total;
    totals.untagged += row.untagged;
    totals.any += row.any;
    totals.all += row.all;
    byStatus[row.status] += row[match];
  }

  const statuses = ["published", "unpublished"] as const;

  return {
    ...totals,
    byStatus: statuses.flatMap((status) =>
      byStatus[status] > 0 ? [{ status, count: byStatus[status] }] : [],
    ),
    drafts,
  };
};

/** 記事一覧で選べる条件ごとの件数と下書きの件数を返す procedure。 */
export const countArticles = adminProcedures.articles.counts.handler(
  async ({ context, input }) =>
    toCounts(
      await countArticlesByStatus(context.db, input),
      input.match ?? "any",
    ),
);
