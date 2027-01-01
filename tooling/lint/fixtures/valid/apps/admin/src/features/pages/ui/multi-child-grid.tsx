import type { ReactNode } from "react";

/** 左右に並べる中身。 */
type Props = {
  /** 左の中身。 */
  before: ReactNode;
  /** 右の中身。 */
  after: ReactNode;
  /** 続けて並べる中身。 */
  children: ReactNode;
};

/** 複数の要素を並べる grid と、子が1つの h-full の要素。 */
export const MultiChildGrid = ({
  before,
  after,
  children,
}: Props): ReactNode => (
  <section className="h-full grid-cols-1">
    <div className="grid grid-cols-2">
      <div>{before}</div>
      <div>{after}</div>
      <div className="inline-grid">{children}</div>
    </div>
  </section>
);
