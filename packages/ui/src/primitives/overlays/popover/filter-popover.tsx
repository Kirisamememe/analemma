import type { ReactNode } from "react";
import { Dialog, DialogTrigger, Popover } from "react-aria-components";

import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";
import { overlayPanel } from "@analemma/ui/primitives/overlays/overlay-panel-style";
import { tv } from "@analemma/ui/tv";

import { FilterSummary, type FilterSummaryItem } from "./filter-summary";

const filterPopover = tv({
  slots: {
    trigger: "-ms-3 flex min-w-0",
    icon: "flex text-fg-muted",
    popover: [
      "z-overlay flex w-72 max-w-full flex-col",
      "overflow-clip rounded-control",
      overlayPanel({ animated: true }),
    ],
    dialog: [
      "flex min-h-0 flex-col outline-hidden",
      "overflow-x-hidden overflow-y-auto overscroll-contain",
    ],
  },
});

const { trigger, icon, popover, dialog } = filterPopover();

type FilterPopoverProps = {
  /** 開くボタンと Popover の名前(読み上げ)。 */
  label: string;
  /** ボタンに並べる、今の条件。 */
  summary: readonly FilterSummaryItem[];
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
      <span className={trigger()}>
        <Button tone="quiet" size="sm" shrink>
          <span className={icon()}>
            <Icon name="funnel" size="sm" />
          </span>
          <span className="sr-only">{label}</span>
          <FilterSummary items={summary} />
        </Button>
      </span>
      <Popover className={popover()} offset={4} placement="bottom start">
        {({ isExiting }) => (
          <Dialog inert={isExiting} aria-label={label} className={dialog()}>
            {children}
          </Dialog>
        )}
      </Popover>
    </DialogTrigger>
  );
};
