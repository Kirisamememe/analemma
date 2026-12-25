import type { ReactNode } from "react";

import { Center, HStack, VStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Icon, type IconName } from "@analemma/ui/primitives/graphics";

const layoutClassNames = {
  dashed: "rounded-surface border border-dashed px-6 py-12",
  screen: "py-12",
  embedded: "",
} as const;

const toneClassNames = {
  neutral: "bg-surface-muted text-fg-muted",
  danger: "bg-danger/10 text-danger",
} as const;

/** 状態を伝える欄に渡す値。 */
type Props = {
  /** 状態を表すアイコン。 */
  icon: IconName;
  /** アイコンの丸の色の用途。 */
  tone: "neutral" | "danger";
  /** 置き方(一覧の中の点線の枠、画面の中身の全体、親の枠の中)。 */
  layout: "dashed" | "screen" | "embedded";
  /** 見出しと補足。 */
  children: ReactNode;
  /** 次にできる操作(ボタンなど)。 */
  actions?: ReactNode;
};

const isShown = (node: ReactNode): boolean =>
  node !== undefined && node !== null && typeof node !== "boolean";

/** アイコン・見出し・補足・操作を真ん中に並べ、欄の状態を伝える。 */
export const StatePanel = ({
  icon,
  tone,
  layout,
  children,
  actions,
}: Props): ReactNode => {
  const gap = layout === "embedded" ? 3 : 4;

  return (
    <VStack
      align="center"
      className={merge("text-center", layoutClassNames[layout])}
      gap={gap}
    >
      <Center
        as="span"
        className={merge("size-control rounded-full", toneClassNames[tone])}
      >
        <Icon name={icon} size="lg" />
      </Center>
      {children}
      {isShown(actions) && <HStack gap={2}>{actions}</HStack>}
    </VStack>
  );
};
