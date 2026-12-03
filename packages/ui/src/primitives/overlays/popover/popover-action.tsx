import type { ReactNode } from "react";
import { Button } from "react-aria-components";

import { Icon, type IconName } from "@analemma/ui/primitives/graphics";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

const popoverAction = tv({
  slots: {
    base: [
      "flex w-full cursor-default items-start gap-2",
      "rounded-xs px-2 py-1 text-start text-fg outline-hidden",
      "is-hovered:state-hover is-focus-shown:focus-ring-inset is-pressed:state-pressed is-disabled:state-disabled",
    ],
    mark: "flex h-5 shrink-0 items-center text-fg-muted",
    label: "min-w-0 grow wrap-anywhere",
  },
});

const { base, mark, label } = popoverAction();

type PopoverActionProps = {
  /** 文言の前に添えるアイコン。 */
  icon: IconName;
  /** 押したときに呼ぶ関数。 */
  onPress: () => void;
  /** 押せないか。 */
  isDisabled?: boolean | undefined;
  /** 文言。 */
  children: string;
};

/** Popover の中で、選択肢の行とそろえて置く操作。 */
export const PopoverAction = ({
  icon,
  onPress,
  isDisabled = false,
  children,
}: PopoverActionProps): ReactNode => (
  <Button
    className={typography({ role: "body", className: base() })}
    isDisabled={isDisabled}
    onPress={() => {
      onPress();
    }}
  >
    <span aria-hidden="true" className={mark()}>
      <Icon name={icon} />
    </span>
    <span className={label()}>{children}</span>
  </Button>
);
