import { type ReactNode, type Ref, useId } from "react";

import { HStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Text } from "@analemma/ui/typography";

import { CountBadge } from "@/components/list-filters/ui/count-badge";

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
      className="group"
      rounded="full"
      size="sm"
      tone={selected ? "accent" : "secondary"}
      aria-label={name}
      aria-describedby={descriptionId}
      aria-pressed={selected}
      onPress={onChange}
    >
      <HStack as="span" gap={1} wrap={false}>
        {pinned && <Icon name="pin" size="sm" />}
        <Text as="span" truncate variant="label">
          {name}
        </Text>
      </HStack>

      <CountBadge
        description={description}
        id={descriptionId}
        count={count}
        selected={selected}
      />
    </Button>
  );
};
