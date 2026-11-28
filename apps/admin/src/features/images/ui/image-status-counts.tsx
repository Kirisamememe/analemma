import type { ReactNode } from "react";

import type { ApiOutputs } from "@/api/api-types";
import { useTranslate } from "@/i18n/use-translate";
import { typography } from "@/ui/typography";

type Props = {
  /** 条件に合うすべての画像を server で数えた、状態別の枚数。 */
  entries: ApiOutputs["admin"]["images"]["counts"]["byStatus"];
};

const labels = {
  published: ["imageDetail.published", "imageFilter.public"],
  unpublished: ["images.unpublished", "imageFilter.private"],
  processing: ["images.converting", "images.converting"],
  failed: ["images.conversionFailed", "imageFilter.conversionFailed"],
} as const;

/** 1枚以上ある状態の名前と枚数。 */
export const ImageStatusCounts = ({ entries }: Props): ReactNode => {
  const t = useTranslate();

  if (entries.length === 0) return null;

  const terms = entries.map(({ status, count }) => {
    const [labelKey, compactKey] = labels[status];
    const full = t(labelKey);
    const compact = t(compactKey);

    const term =
      full === compact ? (
        full
      ) : (
        <>
          <span className="@max-sm/status:sr-only">{full}</span>
          <span aria-hidden="true" className="hidden @max-sm/status:inline">
            {compact}
          </span>
        </>
      );

    return (
      <div
        key={status}
        className="inline-flex min-w-0 items-center gap-1 whitespace-nowrap @max-xs/library:gap-0.5"
      >
        <dt title={full} className="min-w-0 truncate">
          {term}
        </dt>
        <dd className="shrink-0 tabular-nums">{count}</dd>
      </div>
    );
  });

  return (
    <dl
      aria-label={t("imageFilter.statusCounts")}
      className={typography({
        role: "caption",
        className:
          "flex min-w-0 items-center gap-3 text-fg-muted @max-sm/library:gap-2 @max-xs/library:gap-1",
      })}
    >
      {terms}
    </dl>
  );
};
