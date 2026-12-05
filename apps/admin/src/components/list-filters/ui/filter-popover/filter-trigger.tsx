import type { ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";
import { VisuallyHidden } from "@analemma/ui/primitives/visually-hidden";
import { tv } from "@analemma/ui/tv";

import { FilterSummary, type FilterSummaryItem } from "./filter-summary";

const triggerIcon = tv({
  base: "flex text-fg-muted",
});

type FilterTriggerProps = {
  /** 開くボタンの名前(読み上げ)。 */
  label: string;
  /** ボタンに並べる、今の条件。 */
  summary: readonly FilterSummaryItem[];
  /** 絞り込みに使っている条件を読み上げで伝える文言。 */
  activeLabel: string;
};

/** 今の条件を並べた、絞り込みの Popover を開くボタン。 */
export const FilterTrigger = ({
  label,
  summary,
  activeLabel,
}: FilterTriggerProps): ReactNode => (
  <Button tone="quiet" size="sm" shrink>
    <span aria-hidden="true" className={triggerIcon()}>
      <Icon name="funnel" size="sm" />
    </span>
    <VisuallyHidden>{label}</VisuallyHidden>
    <FilterSummary activeLabel={activeLabel} items={summary} />
  </Button>
);
