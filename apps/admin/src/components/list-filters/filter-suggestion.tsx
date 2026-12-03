import { memo, type ReactNode } from "react";

import { conditionKey, type TagCondition } from "./logic/tag-selection";

import { TagSuggestion } from "@/components/tags/ui/tag-suggestion";

type Props = {
  /** 選ぶ条件。 */
  condition: TagCondition;
  /** 画面に出す名前。 */
  name: string;
  /** 単位を含む件数。 */
  detail: string;
  /** この条件を選んでいるか。 */
  selected: boolean;
  /** 固定タグか。 */
  pinned: boolean;
  /** この条件の選択を切り替える操作。 */
  onPick: (condition: TagCondition) => void;
};

const FilterSuggestionContent = ({
  condition,
  name,
  detail,
  selected,
  pinned,
  onPick,
}: Props): ReactNode => (
  <TagSuggestion
    id={conditionKey(condition)}
    name={name}
    detail={detail}
    selected={selected}
    pinned={pinned}
    onPick={() => {
      onPick(condition);
    }}
  />
);

/** Popover で、一覧の条件を選ぶタグの候補。 */
export const FilterSuggestion = memo(FilterSuggestionContent);
