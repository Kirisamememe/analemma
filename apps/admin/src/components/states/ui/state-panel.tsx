import type { ReactNode, Ref } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Icon, type IconName } from "@analemma/ui/primitives/graphics";

const LAYOUT_CLASSES = {
  dashed: "rounded-surface border border-dashed px-6 py-12",
  outlined: "rounded-surface border px-6 py-12",
  screen: "py-12",
  embedded: "",
} as const;

const TONE_CLASSES = {
  neutral: "bg-surface-muted text-fg-muted",
  danger: "bg-danger/10 text-danger",
} as const;

/** 状態を伝える欄に渡す値。 */
type Props = {
  /** 状態を表すアイコン。 */
  icon: IconName;
  /** アイコンの丸の色の用途。 */
  tone: "neutral" | "danger";
  /** 置き方(一覧の中の点線の枠・線の枠、画面の中身の全体、親の枠の中)。 */
  layout: "dashed" | "outlined" | "screen" | "embedded";
  /** 見出しと補足。 */
  children: ReactNode;
  /** 次にできる操作(ボタンなど)。 */
  actions?: ReactNode;
  /** focus を受けられる section 領域として描くときのアクセシブルな名前。 */
  sectionLabel?: string | undefined;
  /** focus を受けられる section 領域の要素の参照。 */
  sectionRef?: Ref<HTMLElement> | undefined;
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
  sectionLabel,
  sectionRef,
}: Props): ReactNode => {
  const gap = layout === "embedded" ? 3 : 4;

  const content = (
    <>
      <span
        className={merge(
          "grid size-control place-items-center rounded-full",
          TONE_CLASSES[tone],
        )}
      >
        <Icon name={icon} size="lg" />
      </span>
      {children}
      {isShown(actions) && <HStack gap={2}>{actions}</HStack>}
    </>
  );

  if (sectionRef !== undefined) {
    return (
      <VStack
        align="center"
        aria-label={sectionLabel}
        as="section"
        className={merge("text-center", LAYOUT_CLASSES[layout])}
        gap={gap}
        ref={sectionRef}
        tabIndex={-1}
      >
        {content}
      </VStack>
    );
  }

  return (
    <VStack
      align="center"
      className={merge("text-center", LAYOUT_CLASSES[layout])}
      gap={gap}
    >
      {content}
    </VStack>
  );
};
