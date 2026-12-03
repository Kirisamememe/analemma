import { type ReactNode, type Ref, useId } from "react";

import { Button } from "@analemma/ui/primitives/button";
import { CountBadge, Icon } from "@analemma/ui/primitives/graphics";
import { tv } from "@analemma/ui/tv";

const tagChoice = tv({
  slots: {
    label: "flex min-w-0 items-center gap-1",
    name: "min-w-0 truncate",
  },
});

const { label, name: nameStyle } = tagChoice();

type Props = {
  /** タグの名前。 */
  name: string;
  /** 固定タグか。 */
  pinned?: boolean;
  /** このタグを選んでいるか。 */
  selected: boolean;
  /** このタグが付いている件数。 */
  count: number;
  /** 単位を含む、読み上げ用の件数。 */
  description: string;
  /** 絞り込み解除後に focus を戻すボタン。 */
  ref?: Ref<HTMLButtonElement>;
  /** 選び直したタグを受け取る操作。 */
  onChange: () => void;
};

/** 選択状態と件数を添えたタグ。 */
export const TagChoice = ({
  name,
  pinned = false,
  selected,
  count,
  description,
  onChange,
  ref,
}: Props): ReactNode => {
  const descriptionId = useId();

  return (
    <Button
      ref={ref}
      rounded="full"
      size="sm"
      tone={selected ? "primary" : "secondary"}
      aria-label={name}
      aria-describedby={descriptionId}
      aria-pressed={selected}
      onPress={onChange}
    >
      <span className={label()}>
        {pinned && <Icon name="pin" size="sm" />}
        <span className={nameStyle()}>{name}</span>
      </span>

      <CountBadge
        description={description}
        id={descriptionId}
        count={count}
        inverted={selected}
      />
    </Button>
  );
};
