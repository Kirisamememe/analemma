import { clearPinnedPosition } from "@/features/tags/pinning/queries/pinned-tags.query";
import { adminProcedures } from "@/procedures";

/** 固定タグを普通のタグに戻す procedure。 */
export const unpinTag = adminProcedures.tags.unpin.handler(
  async ({ context, errors, input }) => {
    const result = await clearPinnedPosition(context.db, input.id);

    switch (result._tag) {
      case "Missing":
        throw errors.NOT_FOUND();
      case "InUse":
        throw errors.TAG_IN_USE();
      case "Unpinned":
        context.logger.write({
          level: "info",
          message: "固定タグを普通のタグに戻した",
          details: { tagId: input.id },
        });
    }
  },
);
