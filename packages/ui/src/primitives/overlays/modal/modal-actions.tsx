import type { ReactNode, Ref } from "react";

import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";

const actions = tv({
  base: [
    "-m-2 inline-flex min-w-0 flex-wrap items-center gap-2",
    "rounded-surface modal-bar-backdrop p-2",
  ],
});

type ModalActionsProps = {
  /** 並べる操作。 */
  children: ReactNode;
  /** 描画した要素を参照する。 */
  ref?: Ref<HTMLDivElement> | undefined;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** モーダルの下端の帯で、操作の背後にぼかしを掛けるまとまり。 */
export const ModalActions = ({
  children,
  ref,
  className,
}: ModalActionsProps): ReactNode => (
  <div className={actions({ className })} ref={ref}>
    {children}
  </div>
);
