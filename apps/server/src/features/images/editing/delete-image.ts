import { deleteImage as deleteImageRow } from "@/features/images/editing/queries/delete-image.query";
import { listDeliveryImages } from "@/features/images/queries/delivery-images.query";
import { lockImage } from "@/features/images/queries/images.query";
import { adminProcedures } from "@/procedures";

/** 画像を、配信用の画像のファイルと一緒に削除する procedure。 */
export const deleteImage = adminProcedures.images.delete.handler(
  async ({ context, errors, input }) => {
    const fileKeys = await context.db.transaction(async (tx) => {
      if (!(await lockImage(tx, input.id))) return undefined;

      const deliveryImages = await listDeliveryImages(tx, [input.id]);

      if (!(await deleteImageRow(tx, input.id))) {
        throw new Error("ロックした画像の行を削除できなかった");
      }

      return deliveryImages.map(({ fileKey }) => fileKey);
    });

    if (fileKeys === undefined) {
      throw errors.NOT_FOUND();
    }

    await context.storage.remove(fileKeys);
    await context.pending.discard(input.id);

    context.logger.write({
      level: "info",
      message: "画像を削除した",
      details: { imageId: input.id },
    });
  },
);
