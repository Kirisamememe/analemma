import { findImages } from "@/features/images/queries/images.query";
import { readImageRelations } from "@/features/images/queries/read-image-relations.query";
import { toAdminImage } from "@/features/images/to-image";
import { adminProcedures } from "@/procedures";

/** 公開しているかによらず、ID で指定した画像を、渡した ID の順に返す procedure。 */
export const getImages = adminProcedures.images.getMany.handler(
  async ({ context, input }) =>
    context.db.transaction(
      async (tx) => {
        const rows = await findImages(tx, input.ids);
        const relations = await readImageRelations(tx, input.ids);

        const found = new Map(
          rows.map((row) => [row.id, toAdminImage(row, relations.get(row.id))]),
        );

        return { images: input.ids.flatMap((id) => found.get(id) ?? []) };
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    ),
);
