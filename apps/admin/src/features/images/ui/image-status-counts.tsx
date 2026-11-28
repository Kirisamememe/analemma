import type { ReactNode } from "react";

import type { ApiOutputs } from "@/api/api-types";
import { useTranslate } from "@/i18n/use-translate";
import { typography } from "@/ui/typography";

type Props = {
  /** 条件に合うすべての画像を server で数えた、状態別の枚数。 */
  entries: ApiOutputs["admin"]["images"]["counts"]["byStatus"];
};

const labels = {
  published: "imageDetail.published",
  unpublished: "images.unpublished",
  processing: "images.converting",
  failed: "images.conversionFailed",
} as const;

/** 1枚以上ある状態の名前と枚数。 */
export const ImageStatusCounts = ({ entries }: Props): ReactNode => {
  const t = useTranslate();

  if (entries.length === 0) return null;

  return (
    <dl
      aria-label={t("imageFilter.statusCounts")}
      className={typography({
        role: "caption",
        className:
          "flex items-center gap-3 text-fg-muted @max-sm/library:gap-2 @max-xs/library:gap-1.5",
      })}
    >
      {entries.map(({ status, count }) => (
        <div
          key={status}
          className="inline-flex items-center gap-1 whitespace-nowrap"
        >
          <dt>{t(labels[status])}</dt>
          <dd className="tabular-nums">{count}</dd>
        </div>
      ))}
    </dl>
  );
};
