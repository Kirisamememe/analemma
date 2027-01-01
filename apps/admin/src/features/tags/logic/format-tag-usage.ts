import { type TagUsage, tagUsage } from "@analemma/contract";

import type { useTranslate } from "@/i18n/use-translate";

const KINDS = tagUsage.keyof().options;

const LABELS = {
  images: "tagManager.usageImages",
  articles: "tagManager.usageArticles",
  pageModules: "tagManager.usagePageModules",
} as const satisfies Record<keyof TagUsage, string>;

/** タグの使用件数の合計。 */
export const totalUsage = (usage: TagUsage): number =>
  KINDS.reduce((total, kind) => total + usage[kind], 0);

/** 使用件数の内訳を、0件のものを省いて1行にまとめる。 */
export const formatTagUsage = (
  t: ReturnType<typeof useTranslate>,
  usage: TagUsage,
): string =>
  totalUsage(usage) === 0
    ? t("tagManager.unusedLabel")
    : KINDS.filter((kind) => usage[kind] > 0)
        .map((kind) => t(LABELS[kind], { count: usage[kind] }))
        .join(t("tagManager.usageSeparator"));
