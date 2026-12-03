import type { ReactNode } from "react";
import { Dialog, DialogTrigger } from "react-aria-components";

import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";
import { ScrollView } from "@analemma/ui/primitives/navigation/scroll/scroll-view";
import { tv } from "@analemma/ui/tv";

import { FilterSummary, type FilterSummaryItem } from "./filter-summary";
import { PopoverPanel } from "./popover-panel";

const filterPopover = tv({
  slots: {
    icon: "flex text-fg-muted",
    dialog: "flex min-h-0 flex-col outline-hidden",
  },
});

const { icon, dialog } = filterPopover();

/** `FilterPopover` に渡す値。 */
type FilterPopoverProps = {
  /** 開くボタンと Popover の名前(読み上げ)。 */
  label: string;
  /** ボタンに並べる、今の条件。 */
  summary: readonly FilterSummaryItem[];
  /** 絞り込みに使っている条件を読み上げで伝える文言。 */
  activeLabel?: string | undefined;
  /** 最初から開いておくか。 */
  defaultOpen?: boolean;
  /** 呼び出し元で開閉を決めるときの、開いているか。 */
  isOpen?: boolean | undefined;
  /** 開閉が変わるときに呼ぶ関数。 */
  onOpenChange?: ((isOpen: boolean) => void) | undefined;
  /** Popover の中の操作。 */
  children: ReactNode;
};

/** 今の条件を並べたボタンと、条件を選び直す Popover。 */
export const FilterPopover = ({
  label,
  summary,
  activeLabel,
  defaultOpen = false,
  isOpen,
  onOpenChange,
  children,
}: FilterPopoverProps): ReactNode => {
  const state = {
    ...(isOpen === undefined ? {} : { isOpen }),
    ...(onOpenChange === undefined ? {} : { onOpenChange }),
  };

  return (
    <DialogTrigger defaultOpen={defaultOpen} {...state}>
      <Button tone="quiet" size="sm" shrink>
        <span className={icon()}>
          <Icon name="funnel" size="sm" />
        </span>
        <span className="sr-only">{label}</span>
        <FilterSummary activeLabel={activeLabel} items={summary} />
      </Button>
      <PopoverPanel width="panel" placement="bottom start">
        {(isExiting) => (
          <Dialog inert={isExiting} aria-label={label} className={dialog()}>
            <ScrollView orientation="vertical" inset="list" label={label}>
              {children}
            </ScrollView>
          </Dialog>
        )}
      </PopoverPanel>
    </DialogTrigger>
  );
};
