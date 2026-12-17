import type { ImageFieldState } from "../ui/field/image-field-panel";

import type { ApiQueryResult } from "@/api/server-state/server-state";
import { toSrcSet } from "@/components/images/logic/delivery-image";
import { toImageStatusView } from "@/components/images/logic/image-status";
import type { LoadedImage } from "@/queries/image-query";

/** 選択中の画像 ID と取得結果から、画像の入力欄が描く状態を決める。 */
export const resolveImageFieldState = (
  value: string | null,
  query: ApiQueryResult<LoadedImage>,
): ImageFieldState => {
  if (value === null) return { _tag: "Empty" };

  if (query._tag === "Loading") return { _tag: "Loading" };

  if (query._tag === "Failed") {
    return {
      _tag: "Failed",
      isRetrying: query.isRetrying,
      onRetry: query.retry,
    };
  }

  if (query.data._tag !== "Succeeded") return { _tag: "Missing" };

  const image = query.data.data;
  const view = toImageStatusView(image.status);
  const name = image.title ?? image.alt ?? undefined;
  const [smallest] = image.deliveryImages;

  if (smallest === undefined) {
    return {
      _tag: "Unavailable",
      name,
      badge: view.badge,
      tone: view.tone,
      isPending: view.isPending,
      message: view.missing,
    };
  }

  return {
    _tag: "Preview",
    name,
    alt: image.alt ?? "",
    src: smallest.url,
    srcSet: toSrcSet(image.deliveryImages),
    width: smallest.width,
    height: smallest.height,
    badge: view.badge,
  };
};
