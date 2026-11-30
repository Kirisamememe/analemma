import { saveTagOrder } from "@/features/tags/queries/tags.query";
import { adminProcedures } from "@/procedures";

/** すべてのタグを並べ直す procedure。 */
export const reorderTags = adminProcedures.tags.reorder.handler(
  async ({ context, errors, input }) => {
    if (!(await saveTagOrder(context.db, input.tagIds))) {
      throw errors.ORDER_MISMATCH();
    }

    context.logger.write({
      level: "info",
      message: "タグを並べ直した",
      details: { count: input.tagIds.length },
    });
  },
);
