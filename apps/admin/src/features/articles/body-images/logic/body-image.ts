import type { BodyImage } from "@/features/articles/editor/logic/body-editor";
import type { AdminImage } from "@/queries/image-query";

const SHARP_WIDTH = 1280; // 本文の幅(約 640px)を、画素の密度が2倍の画面でも粗く見せない幅

/** 管理用 API の画像から、本文に描く画像を作る(配信用の画像が無ければ undefined)。 */
export const toBodyImage = ({
  alt,
  deliveryImages,
}: Pick<AdminImage, "alt" | "deliveryImages">): BodyImage | undefined => {
  const chosen =
    deliveryImages.find(({ width }) => width >= SHARP_WIDTH) ??
    deliveryImages.at(-1);

  return (
    chosen && {
      src: chosen.url,
      width: chosen.width,
      height: chosen.height,
      alt: alt ?? "",
    }
  );
};
