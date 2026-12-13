import { changeTagName } from "@/features/tags/queries/tags.query";
import { adminProcedures } from "@/procedures";

/** タグの名前を変える procedure。 */
export const renameTag = adminProcedures.tags.rename.handler(
  async ({ context, errors, input }) => {
    const result = await changeTagName(context.db, input);

    switch (result._tag) {
      case "Missing":
        throw errors.NOT_FOUND();
      case "NameTaken":
        throw errors.NAME_TAKEN();
      case "Renamed":
        context.logger.write({
          level: "info",
          message: "タグの名前を変えた",
          details: { tagId: input.id },
        });

        return result.row;
    }
  },
);
