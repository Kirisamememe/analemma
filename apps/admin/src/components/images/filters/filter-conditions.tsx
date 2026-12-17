import type { ReactNode } from "react";

import { imageListStatus } from "@analemma/contract";

import type { PreviousSummary } from "./logic/available-image-counts";

import type { ApiOutputs } from "@/api/api-types";
import {
  FilterPopover,
  type TagMatch,
} from "@/components/list-filters/filter-popover";
import { ConditionsMessage } from "@/components/list-filters/ui/conditions-message";
import { ListConditions } from "@/components/list-filters/ui/list-conditions";
import { ListOrder } from "@/components/list-filters/ui/list-order";
import { useTranslate } from "@/i18n/use-translate";
import type { ImageListOptions, ImageScope } from "@/queries/images-query";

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

const NONE: readonly never[] = [];

const NO_COUNTS = {};

type Props = {
  /** 非公開の画像を除いた一覧か。 */
  excludesUnpublished: ImageScope["excludesUnpublished"];
  /** タグを2つ以上選んでいるか。 */
  multiple: boolean;
  /** 選択中の一致条件。 */
  match: ImageListOptions["match"];
  /** 一致条件ごとの枚数。 */
  matchCounts: Pick<ImageCounts, "any" | "all"> | undefined;
  /** 状態別の枚数。 */
  byStatus: ImageCounts["byStatus"] | undefined;
  /** 集計中にボタンに残す内訳。 */
  previousSummary: PreviousSummary | undefined;
  /** 一致条件の集計に失敗したときに件数なしで残す状態。 */
  pendingStatuses?: ImageListOptions["statuses"];
  /** 選んでいる状態。 */
  selected: ImageListOptions["statuses"];
  /** 状態別の枚数を待っているか。 */
  loadingStatuses: boolean;
  /** タグか状態で絞り込んでいるか。 */
  filtered: boolean;
  /** 選択中の並び順。 */
  order: ImageListOptions["order"];
  /** 絞り込みと並び順を選び直す操作。 */
  onChange: ChangeImageFilter;
  /** 絞り込みを解除する操作。 */
  onClear: () => void;
};

/** 状態別の枚数とタグの一致条件を並べたボタンと、一覧の並び順。 */
export const FilterConditions = ({
  excludesUnpublished = false,
  multiple,
  match,
  matchCounts,
  byStatus,
  previousSummary,
  pendingStatuses,
  selected,
  loadingStatuses,
  filtered,
  order,
  onChange,
  onClear,
}: Props): ReactNode => {
  const t = useTranslate();

  const pickMatch = (next: TagMatch) => {
    onChange((current) => ({ ...current, match: next }));
  };

  const onSelect = (statuses: NonNullable<ImageListOptions["statuses"]>) => {
    onChange((current) => ({ ...current, statuses }));
  };

  const previousCounts = previousSummary?.byStatus;
  const previousMatch = previousSummary?.match;
  const summaryCounts = byStatus ?? previousCounts;

  const listed = imageListStatus.options.filter(
    (status) => !(excludesUnpublished && status === "unpublished"),
  );

  const counts =
    summaryCounts === undefined
      ? listed.flatMap((status) =>
          (selected?.includes(status) ?? false) ||
          (pendingStatuses?.includes(status) ?? false)
            ? [{ status, label: t(LABELS[status]) }]
            : [],
        )
      : listed.map((status) => ({
          status,
          label: t(LABELS[status]),
          count:
            summaryCounts.find((entry) => entry.status === status)?.count ?? 0,
        }));

  const statuses =
    previousCounts === undefined
      ? counts
      : counts.map(({ status, label }) => ({ status, label }));

  const summary =
    previousCounts === undefined
      ? undefined
      : { statuses: counts, match: previousMatch };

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
      <FilterPopover
        statuses={statuses}
        previousSummary={summary}
        selection={{ selected: selected ?? NONE, onSelect }}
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
        <ListOrder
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
