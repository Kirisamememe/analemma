import { clearPinnedPosition } from "@/features/tags/pinning/queries/pinned-tags.query";
import { adminProcedures } from "@/procedures";

/** 固定タグを普通のタグに戻す procedure。 */
export const unpinTag = adminProcedures.tags.unpin.handler(
  async ({ context, errors, input }) => {
    if (!(await clearPinnedPosition(context.db, input.id))) {
      throw errors.NOT_FOUND();
    }

    context.logger.write({
      level: "info",
      message: "固定タグを普通のタグに戻した",
      details: { tagId: input.id },
    });
  },
);
