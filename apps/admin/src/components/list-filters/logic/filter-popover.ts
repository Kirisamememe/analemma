import type { FilterSummaryItem } from "../ui/filter-popover/filter-summary";

import type { Locale } from "@/i18n/locales";

/** 状態の名前と、条件に合う件数。 */
export type StatusCount<Status extends string> = {
  /** 状態の値。 */
  readonly status: Status;
  /** 画面に出す名前。 */
  readonly label: string;
  /** 条件に合う件数。 */
  readonly count?: number | undefined;
};

/** 件数が1件以上か未取得の状態と、チェックしている状態。 */
const shownStatuses = <Status extends string>(
  statuses: readonly StatusCount<Status>[],
  selected: readonly Status[],
): StatusCount<Status>[] =>
  statuses.filter(
    ({ status, count }) =>
      count === undefined || count > 0 || selected.includes(status),
  );

/** Popover に並べる状態の選択肢。 */
export const statusOptions = <Status extends string>(
  { statuses, selected }: Pick<SummarySource<Status>, "statuses" | "selected">,
  countLabel: (count: number) => string,
) =>
  statuses.map(({ status, label, count }) => ({
    value: status,
    label,
    detail: count === undefined ? undefined : countLabel(count),
    isDisabled: count === 0 && !selected.includes(status),
  }));

/** ボタンに並べる条件を作るための値。 */
type SummarySource<Status extends string> = {
  /** 状態ごとの件数(画面に出す順)。 */
  statuses: readonly StatusCount<Status>[];
  /** チェックしている状態。 */
  selected: readonly Status[];
  /** タグの一致条件の名前。 */
  match: string | undefined;
  /** 件数の数字を書く言語。 */
  locale: Locale;
};

/** ボタンに並べる状態と件数と、タグの一致条件。 */
export const filterSummary = <Status extends string>({
  statuses,
  selected,
  match,
  locale,
}: SummarySource<Status>): FilterSummaryItem[] => {
  const number = new Intl.NumberFormat(locale);

  return [
    ...shownStatuses(statuses, selected).map(({ status, label, count }) => ({
      id: status,
      label,
      detail: count === undefined ? undefined : number.format(count),
      active: selected.includes(status),
    })),
    ...(match === undefined ? [] : [{ id: "match", label: match }]),
  ];
};
