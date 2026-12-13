import type { ComponentProps, ReactNode } from "react";

import { Button, type PendingState } from "@analemma/ui/primitives/button";

type PickUnion<T, K extends PropertyKey> = T extends unknown
  ? Pick<T, Extract<K, keyof T>>
  : never;

/** 画像ビューアのヘッダー操作ボタンに渡す値。 */
type Props = PickUnion<
  ComponentProps<typeof Button>,
  | "children"
  | "icon"
  | "aria-label"
  | "isPending"
  | "pendingLabel"
  | "tone"
  | "isDisabled"
  | "onPress"
  | "ref"
>;

/** 狭い画面では sm、広い画面では md の高さで表示する画像ビューアの操作ボタン。 */
export const ViewerActionButton = ({
  icon,
  children,
  tone = "secondary",
  isDisabled = false,
  isPending,
  pendingLabel,
  onPress,
  ref,
  "aria-label": ariaLabel,
}: Props): ReactNode => {
  const pending: PendingState =
    isPending === undefined ? {} : { isPending, pendingLabel };

  const shared = {
    tone,
    isDisabled,
    ref,
    ...(onPress === undefined ? {} : { onPress }),
  };

  if (icon !== undefined && children === undefined && ariaLabel !== undefined) {
    return (
      <Button
        aria-label={ariaLabel}
        className={[
          "relative whitespace-nowrap sm:h-control sm:px-0",
          "pointer-coarse:after:absolute pointer-coarse:after:-inset-2",
        ]}
        icon={icon}
        size="sm"
        {...shared}
        {...pending}
      />
    );
  }

  return (
    <Button
      aria-label={ariaLabel}
      className={[
        "relative whitespace-nowrap sm:h-control sm:px-4",
        "pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-2",
      ]}
      icon={icon}
      size="sm"
      {...shared}
      {...pending}
    >
      {children}
    </Button>
  );
};
