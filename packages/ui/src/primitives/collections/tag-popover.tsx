import type { ReactNode, Ref } from "react";
import { Dialog, DialogTrigger } from "react-aria-components";

import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";
import { ScrollView } from "@analemma/ui/primitives/navigation";
import { PopoverPanel } from "@analemma/ui/primitives/overlays/popover/popover-panel";

type Props = {
  /** 暗い地のビューアで開くか。 */
  dark?: boolean;
  /** タグを編集する操作を待っているか。 */
  isDisabled?: boolean | undefined;
  /** Popover を開くボタンに focus を戻すときに使う。 */
  triggerRef?: Ref<HTMLButtonElement>;
  /** Popover を開くボタンの文言。 */
  label: string;
  /** 候補一覧の名前。 */
  title: string;
  /** 絞り込み、ビューア、アップロードで使う入口。 */
  trigger: "overflow" | "add";
  /** 全体をスクロールするか、中身でスクロール領域を決めるか。 */
  scroll?: "panel" | "content";
  /** 候補と選択中のタグ。 */
  children: ReactNode;
};

/** タグの候補を、操作した欄に添えて開く Popover。 */
export const TagPopover = ({
  label,
  dark = false,
  isDisabled = false,
  triggerRef,
  title,
  trigger,
  scroll = "panel",
  children,
}: Props): ReactNode => {
  return (
    <DialogTrigger>
      {trigger === "overflow" ? (
        <Button
          ref={triggerRef}
          isDisabled={isDisabled}
          size="sm"
          tone="quiet"
          icon="ellipsis"
          aria-label={label}
        />
      ) : (
        <Button
          ref={triggerRef}
          isDisabled={isDisabled}
          size="sm"
          rounded="full"
          tone="secondary"
          aria-label={label}
        >
          <Icon name="plus" />
        </Button>
      )}
      <PopoverPanel
        width="panel"
        dark={dark}
        placement={trigger === "add" ? "top start" : "bottom start"}
        shouldFlip={trigger === "overflow"}
      >
        {(isExiting) => (
          <Dialog
            inert={isExiting}
            aria-label={title}
            className="flex min-h-0 flex-col outline-hidden"
          >
            {scroll === "panel" ? (
              <ScrollView orientation="vertical" inset="popover" label={title}>
                <div className="py-3">{children}</div>
              </ScrollView>
            ) : (
              children
            )}
          </Dialog>
        )}
      </PopoverPanel>
    </DialogTrigger>
  );
};
