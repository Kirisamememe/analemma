import type { ReactNode } from "react";

import { type ClassName, merge } from "@analemma/ui/merge";
import { DialogFrame } from "@analemma/ui/primitives/overlays/dialog/dialog-frame";
import { DialogTitle } from "@analemma/ui/primitives/overlays/dialog/dialog-title";

/** `Dialog` に渡す値。 */
type Props = {
  /** 開いているか。 */
  isOpen: boolean;
  /** 開け閉めを知らせる関数。 */
  onOpenChange: (isOpen: boolean) => void;
  /** Dialog の名前。 */
  title: string;
  /** 説明の要素の ID。 */
  descriptionId?: string;
  /** 送信中か。 */
  isPending?: boolean;
  /** backdrop の押下で閉じるか。 */
  isDismissable?: boolean | undefined;
  /** Dialog の中身。 */
  children: ReactNode;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** 確認や短い入力のために、今の画面の上に重ねて開く Dialog。 */
export const Dialog = ({
  isOpen,
  onOpenChange,
  title,
  descriptionId = "",
  isPending = false,
  isDismissable = true,
  children,
  className,
}: Props): ReactNode => (
  <DialogFrame
    className={merge("flex flex-col gap-4", className)}
    descriptionId={descriptionId}
    isDismissable={isDismissable}
    isLocked={isPending}
    isOpen={isOpen}
    onOpenChange={onOpenChange}
    size="dialog"
  >
    <DialogTitle>{title}</DialogTitle>
    {children}
  </DialogFrame>
);
