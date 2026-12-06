import type { ReactNode, Ref } from "react";

import { type ClassName, merge } from "@analemma/ui/merge";

type ModalSectionProps = {
  /** 欄の中身。 */
  children: ReactNode;
  /** 描画した欄を参照する。 */
  ref?: Ref<HTMLDivElement>;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** モーダルの見出しと左右をそろえる欄。 */
export const ModalSection = ({
  children,
  ref,
  className,
}: ModalSectionProps): ReactNode => (
  <div ref={ref} className={merge("px-panel", className)}>
    {children}
  </div>
);
