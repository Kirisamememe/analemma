import type { ReactNode, Ref } from "react";

import {
  GAP_VARIANTS,
  GAP_X_VARIANTS,
  GAP_Y_VARIANTS,
  type Space,
} from "@analemma/ui/layout/space";
import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";

const hStack = tv({
  base: "min-w-0",
  variants: {
    inline: { true: "inline-flex", false: "flex" },
    wrap: { true: "flex-wrap", false: "flex-nowrap" },
    gap: GAP_VARIANTS,
    gapX: GAP_X_VARIANTS,
    gapY: GAP_Y_VARIANTS,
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

type HStackElement =
  | {
      /** コンテナとして描画する要素。 */
      as?: "div" | undefined;
      /** コンテナの要素の参照。 */
      ref?: Ref<HTMLDivElement> | undefined;
    }
  | {
      /** コンテナとして描画する要素。 */
      as: "span";
      /** コンテナの要素の参照。 */
      ref?: Ref<HTMLSpanElement> | undefined;
    }
  | {
      /** コンテナとして描画する要素。 */
      as: "ul";
      /** コンテナの要素の参照。 */
      ref?: Ref<HTMLUListElement> | undefined;
    }
  | {
      /** コンテナとして描画する要素。 */
      as: "ol";
      /** コンテナの要素の参照。 */
      ref?: Ref<HTMLOListElement> | undefined;
    }
  | {
      /** コンテナとして描画する要素。 */
      as: "li";
      /** コンテナの要素の参照。 */
      ref?: Ref<HTMLLIElement> | undefined;
    }
  | {
      /** コンテナとして描画する要素。 */
      as: "fieldset";
      /** コンテナの要素の参照。 */
      ref?: Ref<HTMLFieldSetElement> | undefined;
    }
  | {
      /** コンテナとして描画する要素。 */
      as: "article" | "figcaption" | "header" | "section";
      /** コンテナの要素の参照。 */
      ref?: Ref<HTMLElement> | undefined;
    };

/** 子を横に並べるコンテナに渡す値。 */
type Props = HStackElement & {
  /** 子の間の gap。 */
  gap?: Space;
  /** 子の横方向の gap。 */
  gapX?: Space | undefined;
  /** 子の縦方向の gap。 */
  gapY?: Space | undefined;
  /** 子の横の寄せ方。 */
  justify?: "start" | "center" | "end" | "between";
  /** 子の縦の揃え方。 */
  align?: "center" | "start" | "end" | "baseline" | "stretch";
  /** 入りきらない子を折り返すか。 */
  wrap?: boolean;
  /** インラインのコンテナにするか。 */
  inline?: boolean;
  /** 要素の ID。 */
  id?: string | undefined;
  /** 更新中か。 */
  "aria-busy"?: boolean | undefined;
  /** スクリーンリーダーから隠すか。 */
  "aria-hidden"?: boolean | undefined;
  /** コンテナのアクセシブルな名前。 */
  "aria-label"?: string | undefined;
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** 並べる子。 */
  children: ReactNode;
};

/** 子を横に並べるコンテナ。 */
export const HStack = ({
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

  const attributes = {
    id,
    "aria-busy": ariaBusy,
    "aria-hidden": ariaHidden,
    "aria-label": ariaLabel,
  };

  const boxClassName = hStack({
    inline,
    gap: resolvedGap,
    gapX,
    gapY,
    justify,
    align,
    wrap,
    className,
  });

  switch (as) {
    case undefined:
    case "div":
      return (
        <div {...attributes} className={boxClassName} ref={ref}>
          {children}
        </div>
      );
    case "span":
      return (
        <span {...attributes} className={boxClassName} ref={ref}>
          {children}
        </span>
      );
    case "ul":
      return (
        <ul {...attributes} className={boxClassName} ref={ref}>
          {children}
        </ul>
      );
    case "ol":
      return (
        <ol {...attributes} className={boxClassName} ref={ref}>
          {children}
        </ol>
      );
    case "li":
      return (
        <li {...attributes} className={boxClassName} ref={ref}>
          {children}
        </li>
      );
    case "fieldset":
      return (
        <fieldset {...attributes} className={boxClassName} ref={ref}>
          {children}
        </fieldset>
      );
    case "article":
      return (
        <article {...attributes} className={boxClassName} ref={ref}>
          {children}
        </article>
      );
    case "figcaption":
      return (
        <figcaption {...attributes} className={boxClassName} ref={ref}>
          {children}
        </figcaption>
      );
    case "header":
      return (
        <header {...attributes} className={boxClassName} ref={ref}>
          {children}
        </header>
      );
    case "section":
      return (
        <section {...attributes} className={boxClassName} ref={ref}>
          {children}
        </section>
      );
  }
};
