import { memo, type ReactNode, type Ref } from "react";

import type { ChipCondition } from "./logic/tag-selection";
import { TagChoice } from "./ui/tag-choice";

type Props = {
  /** 選ぶ条件。 */
  condition: ChipCondition;
  /** 画面に出す名前。 */
  name: string;
  /** この条件に当たる件数。 */
  count: number;
  /** この条件を選んでいるか。 */
  selected: boolean;
  /** 固定タグか。 */
  pinned: boolean;
  /** 単位を含む、読み上げ用の件数。 */
  description: string;
  /** 絞り込み解除後に focus を戻すボタン。 */
  ref: Ref<HTMLButtonElement>;
  /** この条件の選択を切り替える操作。 */
  onPick: (condition: ChipCondition) => void;
};

const FilterChipContent = ({
  condition,
  name,
  count,
  description,
  selected,
  pinned,
  onPick,
  ref,
}: Props): ReactNode => (
  <TagChoice
    ref={ref}
    name={name}
    pinned={pinned}
    count={count}
    selected={selected}
    description={description}
    onChange={() => {
      onPick(condition);
    }}
  />
);

/** 一覧の条件を選ぶタグと件数。 */
export const FilterChip = memo(FilterChipContent);
