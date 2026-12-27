import { changePublication } from "@/features/images/publishing/change-publication";
import { adminProcedures } from "@/procedures";

/** 画像を非公開にする procedure。 */
export const unpublishImage = adminProcedures.images.unpublish.handler(
  async ({ context, errors, input }) => {
    const result = await context.db.transaction((tx) =>
      changePublication(tx, {
        id: input.id,
        published: false,
        now: context.clock.now(),
      }),
    );

    switch (result._tag) {
      case "Missing":
        throw errors.NOT_FOUND();
      case "NotConverted":
        throw errors.NOT_CONVERTED();
      case "Changed":
        context.logger.write({
          level: "info",
          message: "画像を非公開にした",
          details: { imageId: result.image.id },
        });

        return result.image;
    }
  },
);
