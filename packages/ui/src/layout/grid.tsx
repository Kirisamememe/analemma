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
      /** grid にする要素。 */
      as?: "div" | undefined;
      /** grid の要素の参照。 */
      ref?: Ref<HTMLDivElement> | undefined;
    }
  | {
      /** grid にする要素。 */
      as: "span";
      /** grid の要素の参照。 */
      ref?: Ref<HTMLSpanElement> | undefined;
    }
  | {
      /** grid にする要素。 */
      as: "ul";
      /** grid の要素の参照。 */
      ref?: Ref<HTMLUListElement> | undefined;
    }
  | {
      /** grid にする要素。 */
      as: "ol";
      /** grid の要素の参照。 */
      ref?: Ref<HTMLOListElement> | undefined;
    }
  | {
      /** grid にする要素。 */
      as: "section";
      /** grid の要素の参照。 */
      ref?: Ref<HTMLElement> | undefined;
    };

/** 子を grid で並べるコンテナに渡す値。 */
type Props = GridElement & {
  /** 子の間の gap。 */
  gap?: Space | undefined;
  /** 子の横方向の gap。 */
  gapX?: Space | undefined;
  /** 子の縦方向の gap。 */
  gapY?: Space | undefined;
  /** 子の縦の揃え方。 */
  align?: "start" | "center" | "end" | "stretch" | "baseline" | undefined;
  /** 子の横の揃え方。 */
  justifyItems?: "start" | "center" | "end" | "stretch" | undefined;
  /** inline-grid にするか。 */
  inline?: boolean;
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** 並べる子。 */
  children: ReactNode;
};

/** 子を grid で並べるコンテナ。 */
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
  const boxClassName = grid({
    inline,
    gap,
    gapX,
    gapY,
    align,
    justifyItems,
    className,
  });

  switch (as) {
    case undefined:
    case "div":
      return (
        <div className={boxClassName} ref={ref}>
          {children}
        </div>
      );
    case "span":
      return (
        <span className={boxClassName} ref={ref}>
          {children}
        </span>
      );
    case "ul":
      return (
        <ul className={boxClassName} ref={ref}>
          {children}
        </ul>
      );
    case "ol":
      return (
        <ol className={boxClassName} ref={ref}>
          {children}
        </ol>
      );
    case "section":
      return (
        <section className={boxClassName} ref={ref}>
          {children}
        </section>
      );
  }
};
