import type { ReactNode } from "react";

import { ZStack } from "@analemma/ui/layout";
import { type ClassName, merge } from "@analemma/ui/merge";
import { Icon, type IconName, Spinner } from "@analemma/ui/primitives/graphics";

const RING_SIZES = { sm: "xs", md: "sm" } as const; // 輪は、アイコンの絵と同じ大きさに見えるよう枠より 2px 小さくする

/** `LeadingIcon` に渡す値。 */
type Props = {
  /** アイコンの名前。 */
  name: IconName;
  /** アイコンの大きさ。 */
  size: "sm" | "md";
  /** アイコンの線の太さ。 */
  weight: "regular" | "bold";
  /** 送信中であることを伝える名前(渡すと、アイコンの代わりに spinner を出す)。 */
  pendingLabel: string | undefined;
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
};

/** 文言の前に添えるアイコン。 */
export const LeadingIcon = ({
  name,
  size,
  weight,
  pendingLabel,
  className,
}: Props): ReactNode => (
  <ZStack align="center" as="span" className={merge("shrink-0", className)}>
    <Icon
      className={pendingLabel === undefined ? undefined : "opacity-0"}
      name={name}
      size={size}
      weight={weight}
    />
    {pendingLabel !== undefined && (
      <Spinner label={pendingLabel} size={RING_SIZES[size]} />
    )}
  </ZStack>
);
