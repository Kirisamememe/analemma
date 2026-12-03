import { memo, type ReactNode, type Ref } from "react";

import type { FilterChoice } from "./filter-picker";
import { TagChoice } from "./ui/tag-choice";

type Props = FilterChoice & {
  /** 単位を含む、読み上げ用の件数。 */
  description: string;
  /** 絞り込み解除後に focus を戻すボタン。 */
  ref: Ref<HTMLButtonElement>;
  /** この条件の選択を切り替える操作。 */
  onPick: (id: string) => void;
};

const FilterChipContent = ({
  id,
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
      onPick(id);
    }}
  />
);

/** 一覧の条件を選ぶタグと件数。 */
export const FilterChip = memo(FilterChipContent);
