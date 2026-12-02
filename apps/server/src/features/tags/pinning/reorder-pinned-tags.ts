import { savePinnedOrder } from "@/features/tags/pinning/queries/pinned-tags.query";
import { adminProcedures } from "@/procedures";

/** すべての固定タグを並べ直す procedure。 */
export const reorderPinnedTags = adminProcedures.tags.reorderPinned.handler(
  async ({ context, errors, input }) => {
    if (!(await savePinnedOrder(context.db, input.tagIds))) {
      throw errors.ORDER_MISMATCH();
    }

    context.logger.write({
      level: "info",
      message: "固定タグを並べ直した",
      details: { count: input.tagIds.length },
    });
  },
);
