import type { ReactNode } from "react";

import { typography } from "@analemma/ui/typography";

import type { ApiOutputs } from "@/api/api-types";
import { useTranslate } from "@/i18n/use-translate";

type Props = {
  /** 次の集計を待っているか。 */
  loading?: boolean;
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
export const ImageStatusCounts = ({
  entries,
  loading = false,
}: Props): ReactNode => {
  const t = useTranslate();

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
        className="inline-flex min-w-0 items-center gap-1 whitespace-nowrap @max-xs/conditions:gap-0.5"
      >
        <dt title={full} className="min-w-0 truncate">
          {term}
        </dt>
        <dd className="shrink-0 tabular-nums">{count}</dd>
      </div>
    );
  });

  return (
    <>
      {loading && (
        <output
          className={typography({
            role: "caption",
            className: "truncate text-fg-muted",
          })}
        >
          {t("imageFilter.loadingStatus")}
        </output>
      )}
      {entries.length > 0 && (
        <dl
          hidden={loading}
          aria-label={t("imageFilter.statusCounts")}
          className={typography({
            role: "caption",
            className:
              "flex min-w-0 items-center gap-3 text-fg-muted @max-sm/conditions:gap-2 @max-xs/conditions:gap-1",
          })}
        >
          {terms}
        </dl>
      )}
    </>
  );
};
