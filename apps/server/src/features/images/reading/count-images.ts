import {
  type ContractInputs,
  type ContractOutputs,
  imageListStatus,
} from "@analemma/contract";

import { countImagesByStatus } from "@/features/images/reading/queries/count-images-by-status.query";
import { countImagesByTag } from "@/features/images/reading/queries/count-images-by-tag.query";
import { adminProcedures } from "@/procedures";

type Counts = Omit<ContractOutputs["admin"]["images"]["counts"], "byTag">;

/** DB の状態別の集計から画像一覧の枚数を求める。 */
export const toCounts = (
  rows: Awaited<ReturnType<typeof countImagesByStatus>>,
  { match = "any", statuses = [] }: ContractInputs["admin"]["images"]["counts"],
): Counts => {
  const byStatus = { published: 0, unpublished: 0, processing: 0, failed: 0 };
  const totals = { total: 0, untagged: 0, any: 0, all: 0 };

  for (const row of rows) {
    totals.total += row.total;
    totals.untagged += row.untagged;

    const status =
      row.status === "unreadable" || row.status === "interrupted"
        ? "failed"
        : row.status;

    byStatus[status] += row[match];

    if (statuses.length === 0 || statuses.includes(status)) {
      totals.any += row.any;
      totals.all += row.all;
    }
  }

  return {
    ...totals,
    byStatus: imageListStatus.options.flatMap((status) =>
      byStatus[status] > 0 ? [{ status, count: byStatus[status] }] : [],
    ),
  };
};

/** 画像一覧で選べる条件ごとの枚数を返す procedure。 */
export const countImages = adminProcedures.images.counts.handler(
  async ({ context, input }) =>
    context.db.transaction(
      async (tx) => ({
        ...toCounts(await countImagesByStatus(tx, input), input),
        byTag: await countImagesByTag(tx, input),
      }),
      { isolationLevel: "repeatable read", accessMode: "read only" },
    ),
);
