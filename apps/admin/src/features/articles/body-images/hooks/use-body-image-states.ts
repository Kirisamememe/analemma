import { MISSING_IMAGE } from "@analemma/contract";

import converting from "../../../../../pictures/converting.svg";
import failed from "../../../../../pictures/failed.svg";
import loading from "../../../../../pictures/loading.svg";

import type { BodyImageStates } from "@/features/articles/body-images/logic/body-image";
import { useTranslate } from "@/i18n/use-translate";

/** 画像を出せない間に代わりに描く絵を、今の言語の alt を添えて返す。 */
export const useBodyImageStates = (): BodyImageStates => {
  const t = useTranslate();
  const { path, ...size } = MISSING_IMAGE; // 管理画面の絵も、同じ大きさで描いてある

  return {
    missing: { ...size, src: path, alt: t("articles.bodyImage.missing") },
    loading: { ...size, src: loading, alt: t("articles.bodyImage.loading") },
    converting: {
      ...size,
      src: converting,
      alt: t("articles.bodyImage.converting"),
    },
    failed: { ...size, src: failed, alt: t("articles.bodyImage.failed") },
  };
};
