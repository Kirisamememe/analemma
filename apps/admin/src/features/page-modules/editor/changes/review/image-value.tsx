import type { ReactNode } from "react";

import { ReviewImage } from "../../../ui/editor/review/review-image";

import { useImage } from "@/components/images/hooks/use-image";
import { resolveImageFieldState } from "@/components/images/logic/resolve-image-field-state";
import { useTranslate } from "@/i18n/use-translate";

/** 確認に出す画像の部品に渡す値。 */
type Props = {
  /** 画像の ID(未選択なら null)。 */
  id: string | null;
};

/** 画像の ID から、確認に出す画像か、その代わりの文言を出す。 */
export const ImageValue = ({ id }: Props): ReactNode => {
  const t = useTranslate();
  const state = resolveImageFieldState(id, useImage(id));

  switch (state._tag) {
    case "Preview":
      return (
        <ReviewImage alt={state.alt} src={state.src} srcSet={state.srcSet} />
      );
    case "Empty":
      return t("pageModuleEditor.review.empty");
    case "Loading":
      return t("ui.loading");
    case "Failed":
      return t("imageDetail.loadFailed");
    case "Missing":
      return t("imageField.missing");
    case "Unavailable":
      return state.name ?? t("imageDetail.untitled");
  }
};
