import { appendTag } from "@/features/tags/queries/tags.query";
import { adminProcedures } from "@/procedures";

/** タグを作る procedure。 */
export const createTag = adminProcedures.tags.create.handler(
  async ({ context, errors, input }) => {
    const created = await appendTag(context.db, input.name);

    if (!created) throw errors.NAME_TAKEN();

    context.logger.write({
      level: "info",
      message: "タグを作った",
      details: { tagId: created.id },
    });

    return created;
  },
);
