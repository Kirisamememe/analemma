import type { ReactNode, Ref } from "react";

import { merge } from "@analemma/ui/merge";

type Props = {
  /** 中身を付ける要素。 */
  ref: Ref<HTMLDivElement>;
  /** 画面の高さに収めるか。 */
  fill: boolean;
};

/** 子が無いか1つだけの要素に付けた grid。 */
export const SingleChildGrid = ({ ref, fill }: Props): ReactNode => (
  <div className={merge("bg-canvas", fill && "grid h-dvh")}>
    <section className="@sm:inline-grid">
      <div className={fill ? "grid h-full" : "h-full"}>
        <div className={`${fill ? "h-full" : ""} grid`} ref={ref} />
      </div>
    </section>
  </div>
);
