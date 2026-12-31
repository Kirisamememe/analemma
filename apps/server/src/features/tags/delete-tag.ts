import { deleteUnusedTag } from "@/features/tags/queries/delete-unused-tag.query";
import { adminProcedures } from "@/procedures";

/** 使っていないタグを削除する procedure。 */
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
          message: "タグを削除した",
          details: { tagId: input.id },
        });
    }
  },
);
