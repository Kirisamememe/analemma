import { type ReactNode, useState } from "react";

import { Text } from "@analemma/ui/typography";

import { FilterSuggestion } from "./filter-suggestion";
import { searchChoices } from "./logic/search-choices";
import type { FilterChoice } from "./logic/tag-choices";
import { conditionKey, type TagCondition } from "./logic/tag-selection";
import { SuggestionList } from "./ui/suggestion-list";

import { TagSearchField } from "@/components/tags/tag-search-field";
import { useTranslate } from "@/i18n/use-translate";

type Props = {
  /** タグ無しに続いて、server が返す順に並べたタグ。 */
  choices: readonly FilterChoice[];
  /** タグ名での検索ができるか。 */
  searchable: boolean;
  /** 単位を含む件数の文言。 */
  countLabel: (count: number) => string;
  /** 選択したタグの条件を切り替える。 */
  onPick: (condition: TagCondition) => void;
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

  const search = searchable ? (
    <TagSearchField value={query} onChange={setQuery} />
  ) : undefined;

  return (
    <SuggestionList label={t("listFilter.tags")} search={search}>
      {filtered.map(({ condition, name, selected, pinned, count }) => (
        <FilterSuggestion
          key={conditionKey(condition)}
          condition={condition}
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
    </SuggestionList>
  );
};
