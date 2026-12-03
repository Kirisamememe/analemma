import { Fragment, type ReactNode } from "react";

import { Icon } from "@analemma/ui/primitives/graphics";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

const filterSummary = tv({
  slots: {
    root: "block min-w-0 truncate text-fg-muted",
    item: "",
    mark: "me-1 inline-flex h-lh items-center align-top",
    detail: "tabular-nums",
    separator: "mx-2 inline-flex h-lh items-center align-top",
    rule: "h-3 separator-s",
  },
  variants: {
    active: {
      true: { item: [typography({ role: "caption-bold" }), "text-fg"] },
    },
  },
});

/** 条件の要約に並べる1つ。 */
export type FilterSummaryItem = {
  /** 並べる中で重ならない値。 */
  readonly id: string;
  /** 条件の名前。 */
  readonly label: string;
  /** 名前の後ろに添える補足(件数など)。 */
  readonly detail?: string | undefined;
  /** 絞り込みに使っているか(太字とチェックのアイコンで出す)。 */
  readonly active?: boolean | undefined;
};

type FilterSummaryProps = {
  /** 並べる条件。 */
  items: readonly FilterSummaryItem[];
  /** 絞り込みに使っている条件を読み上げで伝える文言。 */
  activeLabel?: string | undefined;
};

/** 今の条件を、縦線で区切って1行に並べる。 */
export const FilterSummary = ({
  items,
  activeLabel,
}: FilterSummaryProps): ReactNode => {
  const { root, mark, separator, rule, detail } = filterSummary();

  const entries = items.map((item, index) => ({
    ...item,
    separated: index > 0,
    active: item.active === true,
    note: item.active === true ? activeLabel : undefined,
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
            {entry.active && (
              <span aria-hidden="true" className={mark()}>
                <Icon name="check" size="xs" />
              </span>
            )}
            {entry.label}
            {entry.detail !== undefined && (
              <>
                {" "}
                <span className={detail()}>{entry.detail}</span>
              </>
            )}
            {entry.note !== undefined && (
              <span className="sr-only">{` ${entry.note}`}</span>
            )}
          </span>
        </Fragment>
      ))}
    </span>
  );
};
