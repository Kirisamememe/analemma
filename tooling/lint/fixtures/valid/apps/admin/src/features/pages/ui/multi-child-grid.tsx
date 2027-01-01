import type { ReactNode } from "react";

import { merge } from "@analemma/ui/merge";

/** 左右に並べる中身。 */
type Props = {
  /** 左の中身。 */
  before: ReactNode;
  /** 右の中身。 */
  after: ReactNode;
  /** 一覧の見せ方。 */
  view: "grid" | "list";
  /** 続けて並べる中身。 */
  children: ReactNode;
};

/** 複数の要素を並べる grid と、class ではない "grid" を比べる、子が1つの要素。 */
export const MultiChildGrid = ({
  before,
  after,
  view,
  children,
}: Props): ReactNode => (
  <section className="h-full grid-cols-1">
    <div className="grid grid-cols-2">
      <div className={merge("h-full", view === "grid" && "p-2")}>
        <p className={view === "grid" ? "p-2" : "p-4"}>{before}</p>
      </div>
      <div>{after}</div>
      <div className="inline-grid">{children}</div>
    </div>
  </section>
);
