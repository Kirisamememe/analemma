import type { ReactNode } from "react";
import { Tooltip as AriaTooltip, TooltipTrigger } from "react-aria-components";

import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

import { overlayPanel } from "./overlay-panel-style";

const tooltip = tv({
  base: [
    "max-w-xs rounded-control px-2 py-1",
    overlayPanel(),
    typography({ role: "caption" }),
  ],
});

/** `Tooltip` に渡す値。 */
type Props = {
  /** 操作の名前として出す文言。 */
  label: string;
  /** 文言を添える、focus できる操作。 */
  children: ReactNode;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** アイコンだけの操作に添える、操作の名前の吹き出し。 */
export const Tooltip = ({ label, children, className }: Props): ReactNode => (
  <TooltipTrigger closeDelay={300} delay={400}>
    {children}
    <AriaTooltip
      className={tooltip({ className })}
      offset={6}
      style={{ zIndex: "var(--z-index-overlay)" }}
    >
      {label}
    </AriaTooltip>
  </TooltipTrigger>
);
