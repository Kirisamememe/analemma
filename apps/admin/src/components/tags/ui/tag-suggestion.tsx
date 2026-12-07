import { memo, type ReactNode, useId } from "react";

import { Text } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";

type Props = {
  /** 候補のタグの ID。 */
  id: string;
  /** 候補に表示するタグ名。 */
  name: string;
  /** タグを使っている件数。 */
  detail: ReactNode;
  /** 絞り込みでの選択状態。 */
  selected?: boolean;
  /** 固定タグか。 */
  pinned?: boolean;
  /** タグの変更ができないか。 */
  isDisabled?: boolean | undefined;
  /** このタグを選ぶ操作。 */
  onPick: (id: string, name: string) => void;
};

const SuggestionContent = ({
  id,
  name,
  detail,
  selected,
  pinned = false,
  isDisabled = false,
  onPick,
}: Props): ReactNode => {
  const description = useId();
  const mark = pinned ? "pin" : "tag";

  return (
    <Button
      aria-label={name}
      aria-describedby={detail === undefined ? undefined : description}
      isDisabled={isDisabled}
      aria-pressed={selected}
      size="row"
      tone="option"
      onPress={() => {
        onPick(id, name);
      }}
    >
      <Icon name={selected === true ? "check" : mark} size="sm" />
      <Text
        as="span"
        className="min-w-0 grow text-start"
        truncate
        variant="label"
      >
        {name}
      </Text>
      <Text as="span" id={description} variant="caption" tone="muted">
        {detail}
      </Text>
    </Button>
  );
};

/** タグ名と件数で候補を選ぶ行。 */
export const TagSuggestion = memo(SuggestionContent);
