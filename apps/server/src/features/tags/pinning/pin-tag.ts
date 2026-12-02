import { appendPinnedTag } from "@/features/tags/pinning/queries/pinned-tags.query";
import { adminProcedures } from "@/procedures";

/** タグを固定タグにする procedure。 */
export const pinTag = adminProcedures.tags.pin.handler(
  async ({ context, errors, input }) => {
    if (!(await appendPinnedTag(context.db, input.id))) {
      throw errors.NOT_FOUND();
    }

    context.logger.write({
      level: "info",
      message: "タグを固定タグにした",
      details: { tagId: input.id },
    });
  },
);
