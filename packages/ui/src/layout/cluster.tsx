import type { ReactNode, Ref } from "react";

import type { Space } from "@analemma/ui/layout/space";
import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";

const cluster = tv({
  variants: {
    inline: { true: "inline-flex", false: "flex" },
    wrap: { true: "flex-wrap", false: "min-w-0 flex-nowrap" },
    gap: {
      0: "gap-0",
      0.5: "gap-0.5",
      1: "gap-1",
      1.5: "gap-1.5",
      2: "gap-2",
      3: "gap-3",
      4: "gap-4",
      6: "gap-6",
      8: "gap-8",
      12: "gap-12",
    },
    gapX: {
      0: "gap-x-0",
      0.5: "gap-x-0.5",
      1: "gap-x-1",
      1.5: "gap-x-1.5",
      2: "gap-x-2",
      3: "gap-x-3",
      4: "gap-x-4",
      6: "gap-x-6",
      8: "gap-x-8",
      12: "gap-x-12",
    },
    gapY: {
      0: "gap-y-0",
      0.5: "gap-y-0.5",
      1: "gap-y-1",
      1.5: "gap-y-1.5",
      2: "gap-y-2",
      3: "gap-y-3",
      4: "gap-y-4",
      6: "gap-y-6",
      8: "gap-y-8",
      12: "gap-y-12",
    },
    justify: {
      start: "justify-start",
      center: "justify-center",
      end: "justify-end",
      between: "justify-between",
    },
    align: {
      center: "items-center",
      start: "items-start",
      end: "items-end",
      baseline: "items-baseline",
      stretch: "items-stretch",
    },
  },
});

type ClusterElement =
  | {
      /** 箱にする要素。 */
      as?: "div" | undefined;
      /** 箱の要素の参照。 */
      ref?: Ref<HTMLDivElement> | undefined;
    }
  | {
      /** 箱にする要素。 */
      as: "span";
      /** 箱の要素の参照。 */
      ref?: Ref<HTMLSpanElement> | undefined;
    }
  | {
      /** 箱にする要素。 */
      as: "ul";
      /** 箱の要素の参照。 */
      ref?: Ref<HTMLUListElement> | undefined;
    }
  | {
      /** 箱にする要素。 */
      as: "ol";
      /** 箱の要素の参照。 */
      ref?: Ref<HTMLOListElement> | undefined;
    }
  | {
      /** 箱にする要素。 */
      as: "li";
      /** 箱の要素の参照。 */
      ref?: Ref<HTMLLIElement> | undefined;
    }
  | {
      /** 箱にする要素。 */
      as: "fieldset";
      /** 箱の要素の参照。 */
      ref?: Ref<HTMLFieldSetElement> | undefined;
    }
  | {
      /** 箱にする要素。 */
      as: "article" | "figcaption" | "header" | "section";
      /** 箱の要素の参照。 */
      ref?: Ref<HTMLElement> | undefined;
    };

/** 横に並べる箱に渡す値。 */
type Props = ClusterElement & {
  /** 子の間の空き。 */
  gap?: Space;
  /** 子の横の空き。 */
  gapX?: Space | undefined;
  /** 子の縦の空き。 */
  gapY?: Space | undefined;
  /** 子の横の寄せ方。 */
  justify?: "start" | "center" | "end" | "between";
  /** 子の縦の揃え方。 */
  align?: "center" | "start" | "end" | "baseline" | "stretch";
  /** 入りきらない子を折り返すか。 */
  wrap?: boolean;
  /** インラインの箱にするか。 */
  inline?: boolean;
  /** 要素の ID。 */
  id?: string | undefined;
  /** 更新中か。 */
  "aria-busy"?: boolean | undefined;
  /** 読み上げから隠すか。 */
  "aria-hidden"?: boolean | undefined;
  /** 箱のアクセシブルな名前。 */
  "aria-label"?: string | undefined;
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** 並べる子。 */
  children: ReactNode;
};

/** 子を横に並べる箱。 */
export const Cluster = ({
  as,
  ref,
  gap,
  gapX,
  gapY,
  justify = "start",
  align = "center",
  wrap = true,
  inline = false,
  id,
  "aria-busy": ariaBusy,
  "aria-hidden": ariaHidden,
  "aria-label": ariaLabel,
  className,
  children,
}: Props): ReactNode => {
  const resolvedGap =
    gap ?? (gapX === undefined && gapY === undefined ? 2 : undefined);

  switch (as) {
    case undefined:
    case "div":
      return (
        <div
          id={id}
          aria-busy={ariaBusy}
          aria-hidden={ariaHidden}
          aria-label={ariaLabel}
          className={cluster({
            inline,
            gap: resolvedGap,
            gapX,
            gapY,
            justify,
            align,
            wrap,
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
          id={id}
          aria-busy={ariaBusy}
          aria-hidden={ariaHidden}
          aria-label={ariaLabel}
          className={cluster({
            inline,
            gap: resolvedGap,
            gapX,
            gapY,
            justify,
            align,
            wrap,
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
          id={id}
          aria-busy={ariaBusy}
          aria-hidden={ariaHidden}
          aria-label={ariaLabel}
          className={cluster({
            inline,
            gap: resolvedGap,
            gapX,
            gapY,
            justify,
            align,
            wrap,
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
          id={id}
          aria-busy={ariaBusy}
          aria-hidden={ariaHidden}
          aria-label={ariaLabel}
          className={cluster({
            inline,
            gap: resolvedGap,
            gapX,
            gapY,
            justify,
            align,
            wrap,
            className,
          })}
          ref={ref}
        >
          {children}
        </ol>
      );
    case "li":
      return (
        <li
          id={id}
          aria-busy={ariaBusy}
          aria-hidden={ariaHidden}
          aria-label={ariaLabel}
          className={cluster({
            inline,
            gap: resolvedGap,
            gapX,
            gapY,
            justify,
            align,
            wrap,
            className,
          })}
          ref={ref}
        >
          {children}
        </li>
      );
    case "fieldset":
      return (
        <fieldset
          id={id}
          aria-busy={ariaBusy}
          aria-hidden={ariaHidden}
          aria-label={ariaLabel}
          className={cluster({
            inline,
            gap: resolvedGap,
            gapX,
            gapY,
            justify,
            align,
            wrap,
            className,
          })}
          ref={ref}
        >
          {children}
        </fieldset>
      );
    case "article":
      return (
        <article
          id={id}
          aria-busy={ariaBusy}
          aria-hidden={ariaHidden}
          aria-label={ariaLabel}
          className={cluster({
            inline,
            gap: resolvedGap,
            gapX,
            gapY,
            justify,
            align,
            wrap,
            className,
          })}
          ref={ref}
        >
          {children}
        </article>
      );
    case "figcaption":
      return (
        <figcaption
          id={id}
          aria-busy={ariaBusy}
          aria-hidden={ariaHidden}
          aria-label={ariaLabel}
          className={cluster({
            inline,
            gap: resolvedGap,
            gapX,
            gapY,
            justify,
            align,
            wrap,
            className,
          })}
          ref={ref}
        >
          {children}
        </figcaption>
      );
    case "header":
      return (
        <header
          id={id}
          aria-busy={ariaBusy}
          aria-hidden={ariaHidden}
          aria-label={ariaLabel}
          className={cluster({
            inline,
            gap: resolvedGap,
            gapX,
            gapY,
            justify,
            align,
            wrap,
            className,
          })}
          ref={ref}
        >
          {children}
        </header>
      );
    case "section":
      return (
        <section
          id={id}
          aria-busy={ariaBusy}
          aria-hidden={ariaHidden}
          aria-label={ariaLabel}
          className={cluster({
            inline,
            gap: resolvedGap,
            gapX,
            gapY,
            justify,
            align,
            wrap,
            className,
          })}
          ref={ref}
        >
          {children}
        </section>
      );
  }
};
