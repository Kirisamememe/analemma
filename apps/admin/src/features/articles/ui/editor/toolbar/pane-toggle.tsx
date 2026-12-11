import type { ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";
import { Icon, type IconName } from "@analemma/ui/primitives/graphics";
import { Tooltip } from "@analemma/ui/primitives/overlays";

/** 面を出し入れするボタンに渡す値。 */
type Props = {
  /** ボタンのアイコン。 */
  icon: IconName;
  /** 面を出しているか。 */
  isOpen: boolean;
  /** 面を出すか隠すかを切り替える。 */
  onToggle: () => void;
  /** 広い幅でも文字を添えず、アイコンだけにするか。 */
  iconOnly?: boolean;
  /** 面の名前と、押すと起きることの説明。 */
  labels: Readonly<Record<"name" | "show" | "hide", string>>;
};

/** 操作の段の端に置き、ソースエディタや記事情報の欄を出し入れするボタン(広い幅では文字を添える)。 */
export const PaneToggle = ({
  icon,
  isOpen,
  onToggle,
  iconOnly = false,
  labels,
}: Props): ReactNode => (
  <Tooltip label={isOpen ? labels.hide : labels.show}>
    <Button
      aria-label={labels.name}
      aria-pressed={isOpen}
      className={
        iconOnly
          ? "aspect-square px-0"
          : "aspect-square px-0 @md:aspect-auto @md:px-3"
      }
      size="sm"
      tone={isOpen ? "muted" : "quiet"}
      onPress={onToggle}
    >
      <Icon name={icon} />
      {!iconOnly && <span className="hidden @md:inline">{labels.name}</span>}
    </Button>
  </Tooltip>
);
