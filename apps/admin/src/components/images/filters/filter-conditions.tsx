import type { ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";
import { Tooltip } from "@analemma/ui/primitives/overlays";

import { MatchCount } from "./match-count";

import type { ApiOutputs } from "@/api/api-types";
import { ImageStatusCounts } from "@/components/images/ui/image-status-counts";
import { ListChoices } from "@/components/list-filters/ui/list-choices";
import { ListConditions } from "@/components/list-filters/ui/list-conditions";
import { useTranslate } from "@/i18n/use-translate";
import type { ImageListOptions } from "@/queries/images-query";

/** 現在の一覧の条件をもとに絞り込みと並び順を選び直す操作。 */
export type ChangeImageFilter = (
  update: (current: ImageListOptions) => ImageListOptions,
) => void;

type Props = {
  /** タグを2つ以上選んでいるか。 */
  multiple: boolean;
  /** 選択中の一致条件。 */
  match: ImageListOptions["match"];
  /** 選択中の並び順。 */
  order: ImageListOptions["order"];
  /** 絞り込みと並び順を選び直す操作。 */
  onChange: ChangeImageFilter;
  /** すべてのタグの選択を解除する操作。 */
  onClear: () => void;
  /** 状態別の枚数を待っているか。 */
  loadingStatuses: boolean;
  /** 最後に集計した状態別の枚数。 */
  statuses: ApiOutputs["admin"]["images"]["counts"]["byStatus"] | undefined;
};

/** タグの一致条件または状態別の枚数と、一覧の並び順。 */
export const FilterConditions = ({
  multiple,
  match,
  order,
  onChange,
  onClear,
  statuses,
  loadingStatuses,
}: Props): ReactNode => {
  const t = useTranslate();

  const matches = [
    {
      value: "any",
      label: t("listFilter.matchAny"),
      shortLabel: t("imageFilter.shortAny"),
    },
    {
      value: "all",
      label: t("listFilter.matchAll"),
      shortLabel: t("imageFilter.shortAll"),
    },
  ] as const;

  const orders = [
    { value: "uploaded", label: t("imageFilter.uploaded") },
    { value: "taken", label: t("imageFilter.taken") },
  ] as const;

  const showStatuses = statuses !== undefined || loadingStatuses;

  const filters = (
    <>
      {multiple && (
        <>
          <ListChoices
            variant="match"
            label={t("listFilter.match")}
            options={matches}
            value={match ?? "any"}
            renderCount={(value, id) => <MatchCount id={id} match={value} />}
            onChange={(value) => {
              onChange((current) => ({ ...current, match: value }));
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
      {showStatuses && (
        <ImageStatusCounts entries={statuses ?? []} loading={loadingStatuses} />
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
