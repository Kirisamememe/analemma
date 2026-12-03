import type { ReactNode } from "react";

import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

const filterBreakdown = tv({
  slots: {
    list: "flex flex-col gap-0.5",
    row: "flex items-baseline justify-between gap-3 px-2 py-1",
    label: "min-w-0 wrap-anywhere text-fg",
    detail: "shrink-0 text-fg-muted tabular-nums",
  },
});

const { list, row, label, detail } = filterBreakdown();

/** 内訳の1行。 */
export type FilterBreakdownItem = {
  /** 並べる中で重ならない値。 */
  readonly value: string;
  /** 状態の名前。 */
  readonly label: string;
  /** 件数の文言。 */
  readonly detail: string;
};

type FilterBreakdownProps = {
  /** 状態ごとの件数。 */
  items: readonly FilterBreakdownItem[];
};

/** 状態で絞り込めない一覧の Popover に出す、状態ごとの件数の内訳。 */
export const FilterBreakdown = ({ items }: FilterBreakdownProps): ReactNode => (
  <dl className={list()}>
    {items.map((item) => (
      <div key={item.value} className={row()}>
        <dt className={typography({ role: "body", className: label() })}>
          {item.label}
        </dt>
        <dd className={typography({ role: "caption", className: detail() })}>
          {item.detail}
        </dd>
      </div>
    ))}
  </dl>
);
