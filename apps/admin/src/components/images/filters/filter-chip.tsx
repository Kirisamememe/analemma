import { memo, type ReactNode, type Ref } from "react";

import type { FilterChoice } from "./filter-picker";

import { TagChoice } from "@/components/images/ui/tags/tag-choice";
import { useTranslate } from "@/i18n/use-translate";

type Props = FilterChoice & {
  /** 絞り込み解除後に focus を戻すボタン。 */
  ref: Ref<HTMLButtonElement>;
  /** この条件の選択を切り替える操作。 */
  onPick: (id: string) => void;
};

const FilterChipContent = ({
  id,
  name,
  count,
  selected,
  onPick,
  ref,
}: Props): ReactNode => {
  const t = useTranslate();
  return (
    <TagChoice
      ref={ref}
      name={name}
      count={count}
      selected={selected}
      description={t("imageFilter.count", { count })}
      onChange={() => {
        onPick(id);
      }}
    />
  );
};

/** 一覧の条件を選ぶタグと使用枚数。 */
export const FilterChip = memo(FilterChipContent);
