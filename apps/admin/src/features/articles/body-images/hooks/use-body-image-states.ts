import { MISSING_IMAGE } from "@analemma/contract";

import loading from "../../../../../pictures/loading.svg";

import type { BodyImageStates } from "@/features/articles/body-images/logic/body-image";
import { useTranslate } from "@/i18n/use-translate";

/** 画像を出せない間に描くプレースホルダー画像を、今の言語の alt を添えて返す。 */
export const useBodyImageStates = (): BodyImageStates => {
  const t = useTranslate();
  const { path, ...size } = MISSING_IMAGE; // 管理画面のプレースホルダー画像も、同じ大きさで作ってある

  return {
    missing: { ...size, src: path, alt: t("articles.bodyImage.missing") },
    loading: { ...size, src: loading, alt: t("articles.bodyImage.loading") },
  };
};
