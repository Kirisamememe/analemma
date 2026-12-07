import type { ReactNode, Ref } from "react";

import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";

const center = tv({
  base: "min-w-0 items-center justify-center",
  variants: {
    inline: { true: "inline-flex", false: "flex" },
  },
});

type CenterElement =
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
      as: "output";
      /** 箱の要素の参照。 */
      ref?: Ref<HTMLOutputElement> | undefined;
    };

/** 単一の中身を縦横中央に置く箱に渡す値。 */
type Props = CenterElement & {
  /** インラインの箱にするか。 */
  inline?: boolean;
  /** 読み上げから隠すか。 */
  "aria-hidden"?: boolean | undefined;
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** 中央に置く中身。 */
  children: ReactNode;
};

/** 単一の中身を縦横中央に置く箱。 */
export const Center = ({
  as,
  ref,
  inline = false,
  "aria-hidden": ariaHidden,
  className,
  children,
}: Props): ReactNode => {
  switch (as) {
    case undefined:
    case "div":
      return (
        <div
          aria-hidden={ariaHidden}
          className={center({ inline, className })}
          ref={ref}
        >
          {children}
        </div>
      );
    case "span":
      return (
        <span
          aria-hidden={ariaHidden}
          className={center({ inline, className })}
          ref={ref}
        >
          {children}
        </span>
      );
    case "output":
      return (
        <output
          aria-hidden={ariaHidden}
          className={center({ inline, className })}
          ref={ref}
        >
          {children}
        </output>
      );
  }
};
