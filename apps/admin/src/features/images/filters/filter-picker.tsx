import { type ReactNode, useState } from "react";

import { LibraryBand } from "@/features/images/ui/tags/library-band";
import { TagSuggestion } from "@/features/images/ui/tags/tag-suggestion";
import { useTranslate } from "@/i18n/use-translate";
import { Stack, Text } from "@/ui/layout";
import { TextField } from "@/ui/primitives/form-fields";

/** チップと Popover が共有する絞り込みの選択肢。 */
export type FilterChoice = {
  /** 選択肢を区別する ID。 */
  id: string;
  /** タグの表示名。 */
  name: string;
  /** この条件に該当する画像の総枚数。 */
  count: number;
  /** この条件を選択中か。 */
  selected: boolean;
  /** 選択を切り替える操作。 */
  onPick: () => void;
};

type Props = {
  /** タグ無しに続いて管理順に並べたタグ。 */
  choices: readonly FilterChoice[];
  /** タグ名での検索ができるか。 */
  searchable: boolean;
};

/** タグ名で検索し、一列に収まらない候補からも選べる一覧。 */
export const FilterPicker = ({ choices, searchable }: Props): ReactNode => {
  const t = useTranslate();
  const [query, setQuery] = useState("");
  const filtered = choices.filter(({ name }) => name.includes(query.trim()));

  return (
    <Stack gap={2}>
      {searchable && (
        <TextField
          label={t("imageFilter.search")}
          name="tag-filter-query"
          value={query}
          onChange={setQuery}
        />
      )}
      <LibraryBand variant="suggestions">
        {filtered.map(({ id, name, selected, count, onPick }) => (
          <TagSuggestion
            key={id}
            name={name}
            selected={selected}
            detail={t("imageFilter.count", { count })}
            onPick={onPick}
          />
        ))}
        {filtered.length === 0 && (
          <Text variant="caption" tone="muted">
            {t("imageFilter.noTags")}
          </Text>
        )}
      </LibraryBand>
    </Stack>
  );
};
