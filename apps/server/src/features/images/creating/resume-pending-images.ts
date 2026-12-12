import type { AppContext } from "@/context";
import {
  listPendingImageIds,
  markManyFailed,
} from "@/features/images/creating/queries/pending-image.query";
import { startPendingConversion } from "@/features/images/creating/run-pending-conversion";

/** 止まる前に受け取った画像の変換を続け、変換を待つ画像の無い原本を消す。 */
export const resumePendingImages = async (
  context: AppContext,
): Promise<void> => {
  const imageIds = await listPendingImageIds(context.db);

  await context.pending.sweep(new Set(imageIds));

  const checked = await Promise.all(
    imageIds.map(async (imageId) => ({
      imageId,
      restored: await context.pending.restore(imageId),
    })),
  );

  const missingIds = checked
    .filter(({ restored }) => !restored)
    .map(({ imageId }) => imageId);

  if (missingIds.length > 0) {
    await markManyFailed(context.db, {
      ids: missingIds,
      failure: "interrupted",
    });

    for (const imageId of missingIds) {
      context.logger.write({
        level: "warn",
        message:
          "変換を待つ画像の原本が無いので、変換を終えられなかった状態にした",
        details: { imageId },
      });
    }
  }

  for (const { imageId, restored } of checked) {
    if (restored) {
      startPendingConversion(context, imageId);
    }
  }
};
