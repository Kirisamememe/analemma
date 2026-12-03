import type { ReactNode } from "react";

import type { ApiOutputs } from "@/api/api-types";
import { StatusFilter } from "@/components/list-filters/status-filter";
import { ConditionsMessage } from "@/components/list-filters/ui/conditions-message";
import { ListChoices } from "@/components/list-filters/ui/list-choices";
import { ListConditions } from "@/components/list-filters/ui/list-conditions";
import { useTranslate } from "@/i18n/use-translate";
import type { ImageListOptions } from "@/queries/images-query";

/** 現在の一覧の条件をもとに絞り込みと並び順を選び直す操作。 */
export type ChangeImageFilter = (
  update: (current: ImageListOptions) => ImageListOptions,
) => void;

type ImageCounts = ApiOutputs["admin"]["images"]["counts"];

const LABELS = {
  published: "imageDetail.published",
  unpublished: "images.unpublished",
  processing: "images.converting",
  failed: "images.conversionFailed",
} as const;

const NO_STATUSES: ImageCounts["byStatus"] = [];

const NO_COUNTS = {};

type Props = {
  /** タグを2つ以上選んでいるか。 */
  multiple: boolean;
  /** 選択中の一致条件。 */
  match: ImageListOptions["match"];
  /** 一致条件ごとの枚数(集計を待つ間は無い)。 */
  matchCounts: Pick<ImageCounts, "any" | "all"> | undefined;
  /** 状態別の枚数(集計を待つ間と、タグを2つ以上選んでいる間は無い)。 */
  statuses: ImageCounts["byStatus"] | undefined;
  /** 状態別の枚数を待っているか。 */
  loadingStatuses: boolean;
  /** タグで絞り込んでいるか。 */
  filtered: boolean;
  /** 選択中の並び順。 */
  order: ImageListOptions["order"];
  /** 絞り込みと並び順を選び直す操作。 */
  onChange: ChangeImageFilter;
  /** タグの絞り込みを解除する操作。 */
  onClear: () => void;
};

/** 状態別の枚数とタグの一致条件を並べたボタンと、一覧の並び順。 */
export const FilterConditions = ({
  multiple,
  match,
  matchCounts,
  statuses,
  loadingStatuses,
  filtered,
  order,
  onChange,
  onClear,
}: Props): ReactNode => {
  const t = useTranslate();

  const pickMatch = (next: "any" | "all") => {
    onChange((current) => ({ ...current, match: next }));
  };

  const counts = (statuses ?? NO_STATUSES).map(({ status, count }) => ({
    status,
    label: t(LABELS[status]),
    count,
  }));

  const tags = multiple
    ? {
        match: match ?? "any",
        onMatch: pickMatch,
        counts: matchCounts ?? NO_COUNTS,
      }
    : undefined;

  const orders = [
    { value: "uploaded", label: t("imageFilter.uploaded") },
    { value: "taken", label: t("imageFilter.taken") },
  ] as const;

  const filters = (
    <>
      <StatusFilter
        statuses={counts}
        countLabel={(count) => t("imageFilter.count", { count })}
        tags={tags}
        filtered={filtered}
        onClear={onClear}
      />
      {loadingStatuses && (
        <ConditionsMessage>{t("imageFilter.loadingStatus")}</ConditionsMessage>
      )}
    </>
  );

  return (
    <ListConditions
      filters={filters}
      order={
        <ListChoices
          variant="order"
          label={t("imageFilter.order")}
          options={orders}
          value={order ?? "uploaded"}
          onChange={(value) => {
            onChange((current) => ({ ...current, order: value }));
          }}
        />
      }
    />
  );
};
