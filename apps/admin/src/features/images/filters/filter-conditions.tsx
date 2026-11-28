import type { ReactNode } from "react";

import type { ApiOutputs } from "@/api/api-types";
import { ImageStatusCounts } from "@/features/images/ui/image-status-counts";
import { LibraryBand } from "@/features/images/ui/tags/library-band";
import { LibraryChoices } from "@/features/images/ui/tags/library-choices";
import { useTranslate } from "@/i18n/use-translate";
import type { ImageListOptions } from "@/queries/images-query";
import { Button } from "@/ui/primitives/button";
import { Tooltip } from "@/ui/primitives/overlays";

type Props = {
  /** 一覧の絞り込みと並び順。 */
  options: ImageListOptions;
  /** 絞り込みと並び順を選び直す操作。 */
  onChange: (options: ImageListOptions) => void;
  /** すべてのタグの選択を解除する操作。 */
  onClear: () => void;
  /** 現在の条件で集計した枚数。 */
  counts: ApiOutputs["admin"]["images"]["counts"] | undefined;
};

/** タグの一致条件または状態別の枚数と、一覧の並び順。 */
export const FilterConditions = ({
  options,
  onChange,
  onClear,
  counts,
}: Props): ReactNode => {
  const t = useTranslate();
  const multiple = Array.isArray(options.tags) && options.tags.length > 1;

  const matchChoice = (value: "any" | "all") => {
    const choice = {
      value,
      label: t(
        value === "any" ? "imageFilter.matchAny" : "imageFilter.matchAll",
      ),
      shortLabel: t(
        value === "any" ? "imageFilter.shortAny" : "imageFilter.shortAll",
      ),
    };

    return counts === undefined
      ? choice
      : {
          ...choice,
          count: counts[value],
          countDescription: t("imageFilter.count", { count: counts[value] }),
        };
  };

  const matches = [matchChoice("any"), matchChoice("all")];
  const statuses = multiple ? undefined : counts?.byStatus;

  const orders = [
    { value: "added", label: t("imageFilter.added") },
    { value: "title", label: t("imageFilter.title") },
  ] as const;

  return (
    <LibraryBand variant="conditions">
      <LibraryBand variant="filterStatus">
        {multiple && (
          <>
            <LibraryChoices
              variant="match"
              label={t("imageFilter.match")}
              options={matches}
              value={options.match ?? "any"}
              onChange={(match) => {
                onChange({ ...options, match });
              }}
            />
            <Tooltip label={t("imageFilter.clear")}>
              <Button
                size="sm"
                tone="muted"
                rounded="full"
                icon="funnel-x"
                aria-label={t("imageFilter.clear")}
                onPress={onClear}
              />
            </Tooltip>
          </>
        )}
        {statuses && <ImageStatusCounts entries={statuses} />}
      </LibraryBand>
      <LibraryChoices
        variant="order"
        label={t("imageFilter.order")}
        options={orders}
        value={options.order ?? "added"}
        onChange={(order) => {
          onChange({ ...options, order });
        }}
      />
    </LibraryBand>
  );
};
