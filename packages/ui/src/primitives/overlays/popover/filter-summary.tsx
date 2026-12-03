import { Fragment, type ReactNode } from "react";

import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

const filterSummary = tv({
  slots: {
    root: "block min-w-0 truncate text-fg-muted",
    item: "",
    detail: "tabular-nums",
    separator: "mx-2 inline-flex h-lh items-center align-top",
    rule: "h-3 separator-s",
  },
  variants: { active: { true: { item: "text-fg" } } },
});

/** 条件の要約に並べる1つ。 */
export type FilterSummaryItem = {
  /** 並べる中で重ならない値。 */
  readonly id: string;
  /** 条件の名前。 */
  readonly label: string;
  /** 名前の後ろに添える補足(件数など)。 */
  readonly detail?: string | undefined;
  /** 絞り込みに使っているか(濃い色で出す)。 */
  readonly active?: boolean | undefined;
};

type FilterSummaryProps = {
  /** 並べる条件。 */
  items: readonly FilterSummaryItem[];
};

/** 今の条件を、縦線で区切って1行に並べる。 */
export const FilterSummary = ({ items }: FilterSummaryProps): ReactNode => {
  const { root, separator, rule, detail } = filterSummary();

  const entries = items.map((item, index) => ({
    ...item,
    separated: index > 0,
    active: item.active === true,
  }));

  return (
    <span className={typography({ role: "caption", className: root() })}>
      {entries.map((entry) => (
        <Fragment key={entry.id}>
          {entry.separated && (
            <span aria-hidden="true" className={separator()}>
              <span className={rule()} />
            </span>
          )}
          <span className={filterSummary({ active: entry.active }).item()}>
            {entry.label}
            {entry.detail !== undefined && (
              <>
                {" "}
                <span className={detail()}>{entry.detail}</span>
              </>
            )}
          </span>
        </Fragment>
      ))}
    </span>
  );
};
