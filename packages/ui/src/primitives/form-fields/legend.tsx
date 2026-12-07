import type { ReactNode, Ref } from "react";

import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

const legend = tv({
  base: "max-w-full wrap-anywhere",
  variants: {
    tone: {
      default: "",
      muted: "text-fg-muted",
      danger: "text-danger",
    },
  },
});

/** fieldset の見出しに渡す値。 */
type Props = {
  /** 見出しを参照する ID。 */
  id?: string | undefined;
  /** 文字の役割。 */
  variant?: "label" | "section" | "body" | "caption";
  /** 文字の色の用途。 */
  tone?: "default" | "muted" | "danger";
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** legend 要素の参照。 */
  ref?: Ref<HTMLLegendElement> | undefined;
  /** 見出しの中身。 */
  children: ReactNode;
};

/** fieldset の名前を表す見出し。 */
export const Legend = ({
  id,
  variant = "label",
  tone = "default",
  className,
  ref,
  children,
}: Props): ReactNode => (
  <legend
    className={legend({
      tone,
      className: [typography({ role: variant }), className],
    })}
    id={id}
    ref={ref}
  >
    {children}
  </legend>
);
