import { changePublication } from "@/features/images/publishing/change-publication";
import { adminProcedures } from "@/procedures";

/** 画像を公開する procedure。 */
export const publishImage = adminProcedures.images.publish.handler(
  async ({ context, errors, input }) => {
    const result = await context.db.transaction((tx) =>
      changePublication(tx, {
        id: input.id,
        published: true,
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
          message: "画像を公開した",
          details: { imageId: result.image.id },
        });

        return result.image;
    }
  },
);
