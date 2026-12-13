import { isPinnedOrder } from "@/features/tags/pinning/is-pinned-order";
import {
  listPinnedTagIds,
  updatePinnedOrder,
} from "@/features/tags/pinning/queries/pinned-tags.query";
import { lockTags } from "@/features/tags/queries/tags.query";
import { adminProcedures } from "@/procedures";

/** すべての固定タグを並べ直す procedure。 */
export const reorderPinnedTags = adminProcedures.tags.reorderPinned.handler(
  async ({ context, errors, input }) => {
    const updated = await context.db.transaction(async (tx) => {
      await lockTags(tx);

      const current = await listPinnedTagIds(tx);

      if (!isPinnedOrder(current, input.tagIds)) return false;

      await updatePinnedOrder(tx, input.tagIds);

      return true;
    });

    if (!updated) {
      throw errors.ORDER_MISMATCH();
    }

    context.logger.write({
      level: "info",
      message: "固定タグを並べ直した",
      details: { count: input.tagIds.length },
    });
  },
);
