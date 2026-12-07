import type { PointerEventHandler, ReactNode } from "react";

import { Center } from "@analemma/ui/layout";
import { type ClassName, merge } from "@analemma/ui/merge";

/** 画像ビューアの画像側の領域に渡す値。 */
type Props = {
  /** 画像側の領域に足す class。 */
  className?: ClassName | undefined;
  /** ポインタ押下ハンドラ。 */
  onPointerDown?: PointerEventHandler<HTMLDivElement> | undefined;
  /** ポインタ解放ハンドラ。 */
  onPointerUp?: PointerEventHandler<HTMLDivElement> | undefined;
  /** ポインタ中断ハンドラ。 */
  onPointerCancel?: PointerEventHandler<HTMLDivElement> | undefined;
  /** 画像側の領域の中身。 */
  children: ReactNode;
};

/** 画像ビューアの画像を中央に置く領域。 */
export const ViewerStage = ({
  className,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  children,
}: Props): ReactNode => (
  <div
    className={merge(
      "relative grid grid-rows-1 sm:min-h-0 sm:grow sm:p-6",
      className,
    )}
    onPointerDown={onPointerDown}
    onPointerUp={onPointerUp}
    onPointerCancel={onPointerCancel}
  >
    <Center className="size-full min-h-0">{children}</Center>
  </div>
);
