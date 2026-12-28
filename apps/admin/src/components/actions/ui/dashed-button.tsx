import type { ComponentProps, ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";

/** 破線の全幅トリガーボタンに渡す値。 */
type Props = Pick<
  ComponentProps<typeof Button>,
  "isDisabled" | "onPress" | "ref" | "aria-label" | "aria-describedby"
> & {
  /** ボタンの中身。 */
  children: ReactNode;
};

/** 一覧の先頭やファイル選択に置く、破線枠の全幅ボタン。 */
export const DashedButton = ({
  isDisabled = false,
  onPress,
  ref,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  children,
}: Props): ReactNode => {
  const attributes = {
    ...(ariaLabel === undefined ? {} : { "aria-label": ariaLabel }),
    ...(describedBy === undefined ? {} : { "aria-describedby": describedBy }),
    ...(onPress === undefined ? {} : { onPress }),
  };

  return (
    <Button
      className={[
        "h-auto min-h-12 w-full justify-items-start px-3 py-2",
        "border-dashed border-line text-start is-focus-shown:focus-ring-inset",
      ]}
      isDisabled={isDisabled}
      ref={ref}
      tone="quiet"
      {...attributes}
    >
      {children}
    </Button>
  );
};
