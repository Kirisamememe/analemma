import type { ReactNode, Ref } from "react";

import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

const badge = tv({
  base: "inline-flex shrink-0 items-center rounded-xs border px-1.5",
  variants: {
    tone: {
      neutral: "text-fg-muted",
      info: "border-info bg-info/10 text-info",
      success: "border-success bg-success/10 text-success",
      warning: "border-warning bg-warning/10 text-warning",
      danger: "border-danger bg-danger/10 text-danger",
    },
    variant: {
      outline: "",
      soft: "border-transparent",
    },
  },
  compoundVariants: [
    { tone: "neutral", variant: "soft", className: "bg-fg/10" },
  ],
});

/** バッジに渡す値。 */
type BadgeProps = {
  /** バッジの用途。 */
  tone: "neutral" | "info" | "success" | "warning" | "danger";
  /** 見せ方(線と薄い面の outline か、薄い面だけの soft)。 */
  variant?: "outline" | "soft" | undefined;
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** バッジの要素の参照。 */
  ref?: Ref<HTMLSpanElement> | undefined;
  /** バッジの文言。 */
  children: ReactNode;
};

/** 状態を短く示すバッジ。 */
export const Badge = ({
  tone,
  variant = "outline",
  className,
  ref,
  children,
}: BadgeProps): ReactNode => (
  <span
    className={badge({
      tone,
      variant,
      className: [typography({ role: "caption" }), className],
    })}
    ref={ref}
  >
    {children}
  </span>
);
