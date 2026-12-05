import type { ReactNode } from "react";

import { Cluster, Stack } from "@analemma/ui/layout";
import { Icon, type IconName } from "@analemma/ui/primitives/graphics";
import { tv } from "@analemma/ui/tv";

const statePanel = tv({
  slots: {
    root: "text-center",
    mark: "flex size-control items-center justify-center rounded-full",
  },
  variants: {
    layout: {
      dashed: { root: "rounded-surface border border-dashed px-6 py-12" },
      outlined: { root: "rounded-surface border px-6 py-12" },
      screen: { root: "py-12" },
      embedded: { root: "" },
    },
    tone: {
      neutral: { mark: "bg-surface-muted text-fg-muted" },
      danger: { mark: "bg-danger/10 text-danger" },
    },
  },
});

/** 状態を伝える欄に渡す値。 */
type StatePanelProps = {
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
}: StatePanelProps): ReactNode => {
  const style = statePanel({ layout, tone });

  return (
    <Stack
      align="center"
      className={style.root()}
      gap={layout === "embedded" ? 3 : 4}
    >
      <span className={style.mark()}>
        <Icon name={icon} size="lg" />
      </span>
      {children}
      {isShown(actions) && <Cluster gap={2}>{actions}</Cluster>}
    </Stack>
  );
};
