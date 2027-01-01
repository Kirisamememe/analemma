import type { ReactNode } from "react";

import { type ClassName, merge } from "@analemma/ui/merge";

/** 枠の線を中身に重ねるコンテナに渡す値。 */
type Props = {
  /** コンテナの中身。 */
  children: ReactNode;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** 端まで色を敷いた中身を囲み、枠の線をその上に重ねるコンテナ。 */
export const InsetFrame = ({ children, className }: Props): ReactNode => (
  <div
    className={merge(
      "relative overflow-hidden rounded-control",
      "after:pointer-events-none after:absolute after:inset-0 after:rounded-control after:border",
      className,
    )}
  >
    {children}
  </div>
);
