import { type ReactNode, useState } from "react";

import { Text } from "@analemma/ui/layout";
import { ScrollView } from "@analemma/ui/primitives/navigation";

import { searchChoices } from "./logic/search-choices";
import { ListBand } from "./ui/list-band";

import { TagSearchField } from "@/components/tags/tag-search-field";
import { TagSuggestion } from "@/components/tags/ui/tag-suggestion";
import { useTranslate } from "@/i18n/use-translate";

/** チップと Popover が共有する絞り込みの選択肢。 */
export type FilterChoice = {
  /** 選択肢を区別する ID。 */
  id: string;
  /** タグの表示名。 */
  name: string;
  /** この条件に当たる件数。 */
  count: number;
  /** この条件を選択中か。 */
  selected: boolean;
  /** 固定タグか。 */
  pinned: boolean;
};

type Props = {
  /** タグ無しに続いて、server が返す順に並べたタグ。 */
  choices: readonly FilterChoice[];
  /** タグ名での検索ができるか。 */
  searchable: boolean;
  /** 単位を含む件数の文言。 */
  countLabel: (count: number) => string;
  /** 選択したタグの条件を切り替える。 */
  onPick: (id: string) => void;
};

/** タグ名で検索し、一列に収まらない候補からも選べる一覧。 */
export const FilterPicker = ({
  choices,
  searchable,
  countLabel,
  onPick,
}: Props): ReactNode => {
  const t = useTranslate();
  const [query, setQuery] = useState("");
  const filtered = searchChoices(choices, { query, searchable });

  return (
    <>
      {searchable && (
        <ListBand variant="search">
          <TagSearchField value={query} onChange={setQuery} />
        </ListBand>
      )}
      <ScrollView
        orientation="vertical"
        inset="popover"
        label={t("listFilter.tags")}
        maxHeight={256}
      >
        <ListBand variant={searchable ? "searchResults" : "suggestions"}>
          {filtered.map(({ id, name, selected, pinned, count }) => (
            <TagSuggestion
              key={id}
              id={id}
              name={name}
              selected={selected}
              pinned={pinned}
              detail={countLabel(count)}
              onPick={onPick}
            />
          ))}
          {filtered.length === 0 && (
            <Text variant="caption" tone="muted">
              {t("listFilter.noTags")}
            </Text>
          )}
        </ListBand>
      </ScrollView>
    </>
  );
};
