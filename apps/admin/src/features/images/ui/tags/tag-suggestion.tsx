import { memo, type ReactNode, useId } from "react";

import { Text } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";

type Props = {
  /** 候補のタグの ID。 */
  id: string;
  /** 候補に表示するタグ名。 */
  name: string;
  /** タグを使っている写真の枚数。 */
  detail: ReactNode;
  /** 絞り込みでの選択状態。 */
  selected?: boolean;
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
  isDisabled = false,
  onPick,
}: Props): ReactNode => {
  const description = useId();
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
      <Icon name={selected === true ? "check" : "tag"} size="sm" />
      <span className="min-w-0 grow truncate text-start">
        <Text as="span" variant="label">
          {name}
        </Text>
      </span>
      <Text as="span" id={description} variant="caption" tone="muted">
        {detail}
      </Text>
    </Button>
  );
};

/** タグ名と使用枚数で候補を選ぶ行。 */
export const TagSuggestion = memo(SuggestionContent);
