import { type ReactNode, useState } from "react";
import { flushSync } from "react-dom";

import type { TagFilter } from "@analemma/contract";
import { CheckboxList, RadioList } from "@analemma/ui/primitives/form-fields";
import { ScrollView } from "@analemma/ui/primitives/navigation";
import { Popover } from "@analemma/ui/primitives/overlays";

import {
  shownStatuses,
  filterSummary,
  type StatusCount,
} from "./logic/filter-popover";
import { FilterAction } from "./ui/filter-popover/filter-action";
import { FilterBreakdown } from "./ui/filter-popover/filter-breakdown";
import { FilterSection } from "./ui/filter-popover/filter-section";
import { FilterTrigger } from "./ui/filter-popover/filter-trigger";

import { useLocale, useTranslate } from "@/i18n/use-translate";

/** タグの一致条件。 */
export type TagMatch = NonNullable<TagFilter["match"]>;

/** タグを2つ以上選んだときの、一致条件。 */
export type TagMatchControl = {
  /** 選んでいる一致条件。 */
  match: TagMatch;
  /** 一致条件を選び直す操作。 */
  onMatch: (match: TagMatch) => void;
  /** 数え終えた、一致条件ごとの件数。 */
  counts: Partial<Record<TagMatch, number>>;
};

/** 状態で絞り込める一覧の、チェックしている状態と選び直す操作。 */
export type StatusSelection<Status extends string> = {
  /** チェックしている状態。 */
  selected: readonly Status[];
  /** チェックを切り替えた後の状態を受け取る操作。 */
  onSelect: (selected: Status[]) => void;
};

type Props<Status extends string> = {
  /** 状態ごとの件数(画面に出す順)。 */
  statuses: readonly StatusCount<Status>[];
  /** 状態で絞り込める一覧の、チェックしている状態と選び直す操作。 */
  selection?: StatusSelection<Status> | undefined;
  /** 件数の文言(「4件」「113枚」)。 */
  countLabel: (count: number) => string;
  /** タグを2つ以上選んでいるときの、一致条件。 */
  tags?: TagMatchControl | undefined;
  /** 状態かタグで絞り込んでいるか。 */
  filtered: boolean;
  /** 状態とタグの絞り込みを、まとめて解除する操作。 */
  onClear: () => void;
  /** 最初から開いておくか。 */
  defaultOpen?: boolean;
};

const NOTHING_SELECTED: readonly never[] = [];

/** 状態とタグの一致条件を並べたボタンと、それを選び直したり解除したりする Popover。 */
export const FilterPopover = <Status extends string>({
  statuses,
  selection,
  countLabel,
  tags,
  filtered,
  onClear,
  defaultOpen = false,
}: Props<Status>): ReactNode => {
  const t = useTranslate();
  const locale = useLocale();
  const [open, setOpen] = useState(defaultOpen);
  const selected = selection?.selected ?? NOTHING_SELECTED;

  const match = tags?.match;

  const matchLabel =
    match === undefined
      ? undefined
      : t(match === "any" ? "listFilter.anyTag" : "listFilter.allTags");

  const summary = filterSummary({
    statuses,
    selected,
    match: matchLabel,
    locale,
  });

  const shown = shownStatuses(statuses, selected);
  const hasStatuses = shown.length > 0;
  const hasConditions = hasStatuses || tags !== undefined;

  const statusOptions = shown.map(({ status, label, count }) => ({
    value: status,
    label,
    detail: countLabel(count),
  }));

  const matchDetail = (option: TagMatch) => {
    const count = tags?.counts[option];

    return count === undefined ? undefined : countLabel(count);
  };

  const matchOptions = [
    {
      value: "any",
      label: t("listFilter.matchAny"),
      detail: matchDetail("any"),
    },
    {
      value: "all",
      label: t("listFilter.matchAll"),
      detail: matchDetail("all"),
    },
  ] as const;

  const clear = () => {
    flushSync(() => {
      setOpen(false);
    });
    onClear();
  };

  const label = t("listFilter.conditions");

  const trigger = (
    <FilterTrigger
      activeLabel={t("listFilter.selected")}
      label={label}
      summary={summary}
    />
  );

  const statusSection = hasStatuses ? (
    <FilterSection heading={t("listFilter.status")}>
      {selection ? (
        <CheckboxList
          label={t("listFilter.status")}
          options={statusOptions}
          value={selection.selected}
          onChange={selection.onSelect}
        />
      ) : (
        <FilterBreakdown items={statusOptions} />
      )}
    </FilterSection>
  ) : undefined;

  return (
    <Popover
      isOpen={open}
      label={label}
      trigger={trigger}
      onOpenChange={setOpen}
    >
      <ScrollView scrollbar="overlay" label={label} orientation="vertical">
        {statusSection}
        {tags && (
          <FilterSection
            heading={t("listFilter.match")}
            separated={hasStatuses}
          >
            <RadioList
              label={t("listFilter.match")}
              options={matchOptions}
              value={tags.match}
              onChange={tags.onMatch}
            />
          </FilterSection>
        )}
        <FilterSection separated={hasConditions}>
          <FilterAction icon="funnel-x" isDisabled={!filtered} onPress={clear}>
            {t("listFilter.clear")}
          </FilterAction>
        </FilterSection>
      </ScrollView>
    </Popover>
  );
};
