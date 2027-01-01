import type { PointerEventHandler, ReactNode, Ref } from "react";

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
      as: "output";
      /** コンテナの要素の参照。 */
      ref?: Ref<HTMLOutputElement> | undefined;
    };

/** 単一の中身を縦横中央に置くコンテナに渡す値。 */
type Props = CenterElement & {
  /** インラインのコンテナにするか。 */
  inline?: boolean;
  /** スクリーンリーダーから隠すか。 */
  "aria-hidden"?: boolean | undefined;
  /** ポインターを押したときに呼ぶ関数。 */
  onPointerDown?: PointerEventHandler | undefined;
  /** ポインターを離したときに呼ぶ関数。 */
  onPointerUp?: PointerEventHandler | undefined;
  /** ポインターの操作が取り消されたときに呼ぶ関数。 */
  onPointerCancel?: PointerEventHandler | undefined;
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** 中央に置く中身。 */
  children: ReactNode;
};

/** 単一の中身を縦横中央に置くコンテナ。 */
export const Center = ({
  as,
  ref,
  inline = false,
  "aria-hidden": ariaHidden,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  className,
  children,
}: Props): ReactNode => {
  const attributes = {
    "aria-hidden": ariaHidden,
    onPointerDown,
    onPointerUp,
    onPointerCancel,
  };

  const boxClassName = center({ inline, className });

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
    case "output":
      return (
        <output {...attributes} className={boxClassName} ref={ref}>
          {children}
        </output>
      );
  }
};
