import { type ReactNode, useState } from "react";

import { Cluster } from "@analemma/ui/layout/cluster";
import { merge } from "@analemma/ui/merge";
import { VisuallyHidden } from "@analemma/ui/primitives/visually-hidden";
import { typography } from "@analemma/ui/typography";

import { summaryParts } from "@/components/list-filters/logic/summary-parts";

/** 条件の要約に並べる1つ。 */
export type FilterSummaryItem = {
  /** 並べる中で重ならない値。 */
  readonly id: string;
  /** 条件の名前。 */
  readonly label: string;
  /** 名前の後ろに添える補足(件数など)。 */
  readonly detail?: string | undefined;
  /** 絞り込みに使っているか。 */
  readonly active?: boolean | undefined;
};

type FilterSummaryProps = {
  /** 並べる条件。 */
  items: readonly FilterSummaryItem[];
  /** 絞り込みに使っている条件を読み上げで伝える文言。 */
  activeLabel: string;
};

/** 今の条件を、縦線で区切って1行に並べる。 */
export const FilterSummary = ({
  items,
  activeLabel,
}: FilterSummaryProps): ReactNode => {
  const [previous, setPrevious] = useState(items);
  const parts = summaryParts(previous, items);

  const animate = (row: HTMLSpanElement | null) => {
    if (!row) return;

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const animations = Array.from(row.children).flatMap((element, index) => {
      const entry = parts[index];
      const [running] = element.getAnimations();

      if (reduce || !entry || (!entry.entering && !entry.exiting)) {
        running?.cancel();

        return [];
      }

      if (running) return [running];

      const width = element.getBoundingClientRect().width;

      if (width === 0) return [];

      return [
        element.animate(
          [
            { width: "0px", opacity: 0 },
            { width: `${width}px`, opacity: 1 },
          ],
          {
            duration: 280,
            easing: "cubic-bezier(0.4, 0, 0.2, 1)",
            direction: entry.exiting ? "reverse" : "normal",
            fill: "both",
          },
        ),
      ];
    });

    if (animations.length === 0) {
      if (previous !== items) setPrevious(items);

      return;
    }

    let active = true;

    void Promise.allSettled(
      animations.map((animation) => animation.finished),
    ).finally(() => {
      if (active) setPrevious(items);
    });

    return () => {
      active = false;
    };
  };

  const entries = parts.map(({ key, item, exiting }) => {
    const active = item?.active === true;

    const content =
      item === undefined ? (
        <Cluster
          as="span"
          className="mx-2 h-lh align-top"
          gap={0}
          inline
          wrap={false}
        >
          <span className="h-3 separator-s" />
        </Cluster>
      ) : (
        <span
          className={merge(
            active && [typography({ role: "caption-bold" }), "text-fg"],
          )}
        >
          {item.label}
          {item.detail !== undefined && (
            <>
              {" "}
              <span className="tabular-nums">{item.detail}</span>
            </>
          )}
          {active && <VisuallyHidden>{` ${activeLabel}`}</VisuallyHidden>}
        </span>
      );

    return (
      <span
        key={key}
        aria-hidden={exiting || item === undefined}
        className="inline-block overflow-clip align-top"
      >
        {content}
      </span>
    );
  });

  return (
    <span
      ref={animate}
      className={merge(
        typography({ role: "caption" }),
        "block min-w-0 truncate text-fg-muted",
      )}
    >
      {entries}
    </span>
  );
};
