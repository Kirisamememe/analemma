import type { ReactNode, Ref } from "react";
import { Label as AriaLabel } from "react-aria-components";

import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

const label = tv({
  variants: {
    wrap: { true: "wrap-anywhere" },
    tone: {
      default: "",
      muted: "text-fg-muted",
      danger: "text-danger",
    },
  },
});

/** ラベルに渡す値。 */
type Props = {
  /** 結び付ける入力欄の ID。 */
  htmlFor?: string | undefined;
  /** このラベルを参照する ID。 */
  id?: string | undefined;
  /** 文字の役割(`none` は子の部品に任せる)。 */
  variant?: "label" | "body" | "caption" | "none";
  /** 文字の色の用途。 */
  tone?: "default" | "muted" | "danger";
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** ラベルの要素の参照。 */
  ref?: Ref<HTMLLabelElement> | undefined;
  /** ラベルの中身。 */
  children: ReactNode;
};

/** 入力欄に名前を結び付けるラベル。 */
export const Label = ({
  htmlFor,
  id,
  variant = "label",
  tone = "default",
  className,
  ref,
  children,
}: Props): ReactNode => {
  const attributes = {
    ...(htmlFor === undefined ? {} : { htmlFor }),
    ...(id === undefined ? {} : { id }),
    ...(ref === undefined ? {} : { ref }),
  };

  return (
    <AriaLabel
      className={label({
        tone,
        wrap: variant !== "none",
        className:
          variant === "none"
            ? className
            : [typography({ role: variant }), className],
      })}
      {...attributes}
    >
      {children}
    </AriaLabel>
  );
};
