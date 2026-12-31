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
      /** 子を重ねるコンテナとして描画する要素。 */
      as?: "div" | undefined;
      /** コンテナの要素の参照。 */
      ref?: Ref<HTMLDivElement> | undefined;
    }
  | {
      /** 子を重ねるコンテナとして描画する要素。 */
      as: "span";
      /** コンテナの要素の参照。 */
      ref?: Ref<HTMLSpanElement> | undefined;
    }
  | {
      /** 子を重ねるコンテナとして描画する要素。 */
      as: "figure";
      /** コンテナの要素の参照。 */
      ref?: Ref<HTMLElement> | undefined;
    };

/** 複数の子を同じ領域に重ねるコンテナに渡す値。 */
type Props = ZStackElement & {
  /** インラインのコンテナにするか。 */
  inline?: boolean;
  /** 重ねた子の揃え方。 */
  align?: "stretch" | "center" | "start" | "end";
  /** スクリーンリーダーから隠すか。 */
  "aria-hidden"?: boolean | undefined;
  /** 中身の操作や読み上げをまとめて止めるか。 */
  inert?: boolean | undefined;
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** 重ねる子。 */
  children: ReactNode;
};

/** 複数の子を同じセルに重ねて配置するコンテナ。 */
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
  const attributes = { "aria-hidden": ariaHidden, inert };

  const boxClassName = zStack({ inline, align, className });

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
    case "figure":
      return (
        <figure {...attributes} className={boxClassName} ref={ref}>
          {children}
        </figure>
      );
  }
};
