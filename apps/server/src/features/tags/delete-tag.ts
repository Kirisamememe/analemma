import { deleteUnusedTag } from "@/features/tags/queries/tags.query";
import { adminProcedures } from "@/procedures";

/** 画像に付いていないタグを消す procedure。 */
export const deleteTag = adminProcedures.tags.delete.handler(
  async ({ context, errors, input }) => {
    const result = await deleteUnusedTag(context.db, input.id);

    switch (result._tag) {
      case "Missing":
        throw errors.NOT_FOUND();
      case "InUse":
        throw errors.TAG_IN_USE();
      case "Deleted":
        context.logger.write({
          level: "info",
          message: "タグを消した",
          details: { tagId: input.id },
        });
    }
  },
);
