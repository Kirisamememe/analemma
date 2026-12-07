import type { ReactNode, Ref } from "react";

import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";

const zStack = tv({
  base: "min-w-0 *:col-start-1 *:row-start-1",
  variants: {
    inline: { true: "inline-grid", false: "grid" },
    align: {
      stretch: "place-items-stretch",
      center: "place-items-center",
      start: "items-start justify-items-start",
      end: "items-end justify-items-end",
    },
  },
});

type ZStackElement =
  | {
      /** 重ねる箱にする要素。 */
      as?: "div" | undefined;
      /** 箱の要素の参照。 */
      ref?: Ref<HTMLDivElement> | undefined;
    }
  | {
      /** 重ねる箱にする要素。 */
      as: "span";
      /** 箱の要素の参照。 */
      ref?: Ref<HTMLSpanElement> | undefined;
    }
  | {
      /** 重ねる箱にする要素。 */
      as: "figure";
      /** 箱の要素の参照。 */
      ref?: Ref<HTMLElement> | undefined;
    };

/** 複数の子を同じ領域に重ねる箱に渡す値。 */
type Props = ZStackElement & {
  /** インラインの箱にするか。 */
  inline?: boolean;
  /** 重ねた子の揃え方。 */
  align?: "stretch" | "center" | "start" | "end";
  /** 読み上げから隠すか。 */
  "aria-hidden"?: boolean | undefined;
  /** 中身の操作や読み上げをまとめて止めるか。 */
  inert?: boolean | undefined;
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** 重ねる子。 */
  children: ReactNode;
};

/** 複数の子を同じセルに重ねて配置する箱。 */
export const ZStack = ({
  as,
  ref,
  inline = false,
  align = "stretch",
  "aria-hidden": ariaHidden,
  inert,
  className,
  children,
}: Props): ReactNode => {
  switch (as) {
    case undefined:
    case "div":
      return (
        <div
          aria-hidden={ariaHidden}
          className={zStack({ inline, align, className })}
          inert={inert}
          ref={ref}
        >
          {children}
        </div>
      );
    case "span":
      return (
        <span
          aria-hidden={ariaHidden}
          className={zStack({ inline, align, className })}
          inert={inert}
          ref={ref}
        >
          {children}
        </span>
      );
    case "figure":
      return (
        <figure
          aria-hidden={ariaHidden}
          className={zStack({ inline, align, className })}
          inert={inert}
          ref={ref}
        >
          {children}
        </figure>
      );
  }
};
