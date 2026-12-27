import type { ReactNode, Ref } from "react";

import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";

const overlay = tv({
  base: "pointer-events-none absolute",
  variants: {
    placement: {
      fill: "inset-0",
      top: "inset-x-0 top-0",
      bottom: "inset-x-0 bottom-0",
      start: "inset-y-0 inset-s-0",
      end: "inset-y-0 inset-e-0",
      "top-inset": "inset-x-2 top-2",
      "top-end": "inset-e-2 top-2",
    },
    align: {
      center: "flex items-center justify-center",
    },
  },
});

type OverlayElement =
  | {
      /** 重ねる層にする要素。 */
      as?: "div" | undefined;
      /** 層の要素の参照。 */
      ref?: Ref<HTMLDivElement> | undefined;
    }
  | {
      /** 重ねる層にする要素。 */
      as: "span";
      /** 層の要素の参照。 */
      ref?: Ref<HTMLSpanElement> | undefined;
    };

/** 親の大きさに影響させず重ねる層に渡す値。 */
type Props = OverlayElement & {
  /** 親のどの位置に重ねるか。 */
  placement?:
    | "fill"
    | "top"
    | "bottom"
    | "start"
    | "end"
    | "top-inset"
    | "top-end";
  /** 重ねた中身の揃え方。 */
  align?: "center" | undefined;
  /** 要素の ID。 */
  id?: string | undefined;
  /** 読み上げから隠すか。 */
  "aria-hidden"?: boolean | undefined;
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** 重ねる中身。 */
  children?: ReactNode;
};

/** 位置の基準となる親の上に重ね、ポインタの操作を下に通す層。 */
export const Overlay = ({
  as,
  ref,
  placement = "fill",
  align,
  id,
  "aria-hidden": ariaHidden,
  className,
  children,
}: Props): ReactNode => {
  const attributes = { "aria-hidden": ariaHidden, id };

  const variants = { placement, align, className };

  switch (as) {
    case undefined:
    case "div":
      return (
        <div {...attributes} className={overlay(variants)} ref={ref}>
          {children}
        </div>
      );
    case "span":
      return (
        <span {...attributes} className={overlay(variants)} ref={ref}>
          {children}
        </span>
      );
  }
};
