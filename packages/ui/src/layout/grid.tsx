import type { ReactNode, Ref } from "react";

import {
  GAP_VARIANTS,
  GAP_X_VARIANTS,
  GAP_Y_VARIANTS,
  type Space,
} from "@analemma/ui/layout/space";
import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";

const grid = tv({
  base: "min-w-0",
  variants: {
    inline: { true: "inline-grid", false: "grid" },
    gap: GAP_VARIANTS,
    gapX: GAP_X_VARIANTS,
    gapY: GAP_Y_VARIANTS,
    align: {
      start: "items-start",
      center: "items-center",
      end: "items-end",
      stretch: "items-stretch",
      baseline: "items-baseline",
    },
    justifyItems: {
      start: "justify-items-start",
      center: "justify-items-center",
      end: "justify-items-end",
      stretch: "justify-items-stretch",
    },
  },
});

type GridElement =
  | {
      /** 格子にする要素。 */
      as?: "div" | undefined;
      /** 格子の要素の参照。 */
      ref?: Ref<HTMLDivElement> | undefined;
    }
  | {
      /** 格子にする要素。 */
      as: "span";
      /** 格子の要素の参照。 */
      ref?: Ref<HTMLSpanElement> | undefined;
    }
  | {
      /** 格子にする要素。 */
      as: "ul";
      /** 格子の要素の参照。 */
      ref?: Ref<HTMLUListElement> | undefined;
    }
  | {
      /** 格子にする要素。 */
      as: "ol";
      /** 格子の要素の参照。 */
      ref?: Ref<HTMLOListElement> | undefined;
    }
  | {
      /** 格子にする要素。 */
      as: "section";
      /** 格子の要素の参照。 */
      ref?: Ref<HTMLElement> | undefined;
    };

/** 格子状に並べる箱に渡す値。 */
type Props = GridElement & {
  /** 子の間の空き。 */
  gap?: Space | undefined;
  /** 子の横の空き。 */
  gapX?: Space | undefined;
  /** 子の縦の空き。 */
  gapY?: Space | undefined;
  /** 子の縦の揃え方。 */
  align?: "start" | "center" | "end" | "stretch" | "baseline" | undefined;
  /** 子の横の揃え方。 */
  justifyItems?: "start" | "center" | "end" | "stretch" | undefined;
  /** インラインの格子にするか。 */
  inline?: boolean;
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** 並べる子。 */
  children: ReactNode;
};

/** 子を格子状に並べる箱。 */
export const Grid = ({
  as,
  ref,
  gap,
  gapX,
  gapY,
  align,
  justifyItems,
  inline = false,
  className,
  children,
}: Props): ReactNode => {
  switch (as) {
    case undefined:
    case "div":
      return (
        <div
          className={grid({
            inline,
            gap,
            gapX,
            gapY,
            align,
            justifyItems,
            className,
          })}
          ref={ref}
        >
          {children}
        </div>
      );
    case "span":
      return (
        <span
          className={grid({
            inline,
            gap,
            gapX,
            gapY,
            align,
            justifyItems,
            className,
          })}
          ref={ref}
        >
          {children}
        </span>
      );
    case "ul":
      return (
        <ul
          className={grid({
            inline,
            gap,
            gapX,
            gapY,
            align,
            justifyItems,
            className,
          })}
          ref={ref}
        >
          {children}
        </ul>
      );
    case "ol":
      return (
        <ol
          className={grid({
            inline,
            gap,
            gapX,
            gapY,
            align,
            justifyItems,
            className,
          })}
          ref={ref}
        >
          {children}
        </ol>
      );
    case "section":
      return (
        <section
          className={grid({
            inline,
            gap,
            gapX,
            gapY,
            align,
            justifyItems,
            className,
          })}
          ref={ref}
        >
          {children}
        </section>
      );
  }
};
