import { type ReactNode, useState } from "react";

import { LibraryBand } from "@/features/images/ui/tags/library-band";
import { TagSuggestion } from "@/features/images/ui/tags/tag-suggestion";
import { useTranslate } from "@/i18n/use-translate";
import { Text } from "@/ui/layout";
import { TextField } from "@/ui/primitives/form-fields";
import { ScrollView } from "@/ui/primitives/navigation";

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
};

type Props = {
  /** タグ無しに続いて管理順に並べたタグ。 */
  choices: readonly FilterChoice[];
  /** タグ名での検索ができるか。 */
  searchable: boolean;
  /** 選択したタグの条件を切り替える。 */
  onPick: (id: string) => void;
};

/** タグ名で検索し、一列に収まらない候補からも選べる一覧。 */
export const FilterPicker = ({
  choices,
  searchable,
  onPick,
}: Props): ReactNode => {
  const t = useTranslate();
  const [query, setQuery] = useState("");
  const filtered = choices.filter(({ name }) => name.includes(query.trim()));

  return (
    <>
      {searchable && (
        <LibraryBand variant="search">
          <TextField
            label={t("imageFilter.search")}
            name="tag-filter-query"
            value={query}
            onChange={setQuery}
          />
        </LibraryBand>
      )}
      <ScrollView
        orientation="vertical"
        inset="popover"
        label={t("imageFilter.tags")}
        maxHeight={256}
      >
        <LibraryBand variant={searchable ? "searchResults" : "suggestions"}>
          {filtered.map(({ id, name, selected, count }) => (
            <TagSuggestion
              key={id}
              id={id}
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
      </ScrollView>
    </>
  );
};
