import type { ReactNode } from "react";
import { Dialog, DialogTrigger } from "react-aria-components";

import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";

import {
  PopoverPanel,
  type PopoverPlacement,
  type PopoverWidth,
} from "./popover-panel";

const dialogStyle = tv({
  base: "flex min-h-0 flex-col outline-hidden",
});

type PopoverOpenState =
  | {
      /** 最初から開いておくか。 */
      defaultOpen?: boolean | undefined;
      /** 呼び出し元で開閉を決めるときの、開いているか(非制御では渡さない)。 */
      isOpen?: undefined;
      /** 開閉が変わるときに呼ぶ関数。 */
      onOpenChange?: ((isOpen: boolean) => void) | undefined;
    }
  | {
      /** 最初から開いておくか(制御では渡さない)。 */
      defaultOpen?: undefined;
      /** 呼び出し元で開閉を決めるときの、開いているか。 */
      isOpen: boolean;
      /** 開閉が変わるときに呼ぶ関数。 */
      onOpenChange?: ((isOpen: boolean) => void) | undefined;
    };

/** `Popover` に渡す値。 */
type Props = PopoverOpenState & {
  /** Popover を開く操作。 */
  trigger: ReactNode;
  /** Popover の名前(読み上げ)。 */
  label: string;
  /** 面の幅。 */
  width?: PopoverWidth;
  /** 開いたボタンのどちら側に出すか。 */
  placement?: PopoverPlacement;
  /** 収まらないときに、反対の側へ出し直すか。 */
  shouldFlip?: boolean;
  /** 暗い配色で開くか。 */
  dark?: boolean;
  /** パネルの中身。 */
  children: ReactNode;
  /** パネルに足すクラス名。 */
  panelClassName?: ClassName | undefined;
  /** 中身に足すクラス名。 */
  className?: ClassName | undefined;
};

/** 押した操作に添えて、浮いたパネルを開く Popover。 */
export const Popover = ({
  trigger,
  label,
  width = "md",
  placement = "bottom start",
  shouldFlip = true,
  dark = false,
  defaultOpen = false,
  isOpen,
  onOpenChange,
  children,
  panelClassName,
  className,
}: Props): ReactNode => {
  const state = {
    ...(isOpen === undefined ? {} : { isOpen }),
    ...(onOpenChange === undefined ? {} : { onOpenChange }),
  };

  return (
    <DialogTrigger defaultOpen={defaultOpen} {...state}>
      {trigger}
      <PopoverPanel
        className={panelClassName}
        dark={dark}
        placement={placement}
        shouldFlip={shouldFlip}
        width={width}
      >
        {(isExiting) => (
          <Dialog
            aria-label={label}
            className={dialogStyle({ className })}
            inert={isExiting}
          >
            {children}
          </Dialog>
        )}
      </PopoverPanel>
    </DialogTrigger>
  );
};
