import type { ReactNode } from "react";

import { merge } from "@analemma/ui/tv";

import { nest, nestLine, panel } from "./styles";

const toneClassNames = {
  neutral: "bg-surface-muted text-fg-muted",
  danger: "bg-danger/10 text-danger",
} as const;

const activeClassName = "underline underline-offset-4";

const actionClassName = ["rounded-full bg-scrim/60", "text-on-media"];

type BoxInput = {
  /** 呼び出し元が足す class。 */
  className?: string | readonly string[] | undefined;
};

/** `CheckedCalls` に渡す値。 */
type Props = {
  /** 呼び出し元が足す class。 */
  readonly className?: string;
  /** 色の用途。 */
  readonly tone: keyof typeof toneClassNames;
  /** 選んでいるか。 */
  readonly active: boolean;
  /** 内側の部品。 */
  readonly Box: (props: BoxInput) => ReactNode;
};

/** class の検査が中身を読める呼び出しと変数を、className に渡す。 */
export const CheckedCalls = ({ className, tone, active, Box }: Props) => {
  const panelClassName = panel({ className: [nest.marker(), className] });
  const markerClassName = nest.marker();
  const mergedClassName = merge(panelClassName, active && markerClassName);

  return (
    <>
      <span className={panelClassName} />
      <span className={mergedClassName} />
      <span className={panel({ className: markerClassName })} />
      <span className={panel({ className })} />
      <span className={panel({ className: "p-4" })} />
      <span className={nest.marker()} />
      <span className={nestLine.columnGap({ class: active && "gap-2" })} />
      <span className={merge("rounded-full", toneClassNames[tone])} />
      <span className={merge(active && activeClassName)} />
      <span className={activeClassName} />
      <Box className={actionClassName} />
      <Box className={[toneClassNames.neutral, "px-4"]} />
    </>
  );
};
