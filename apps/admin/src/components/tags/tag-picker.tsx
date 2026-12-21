import { type ReactNode, type RefObject, useState } from "react";

import { tagName } from "@analemma/contract";
import { HStack, VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Text } from "@analemma/ui/typography";

import { RemovableTag } from "./removable-tag";

import { TagSearchField } from "@/components/tags/tag-search-field";
import { TagSuggestion } from "@/components/tags/ui/tag-suggestion";
import { useTranslate } from "@/i18n/use-translate";
import type { AttachedTag } from "@/queries/tags-query";

/** 付けるタグの候補と操作。 */
type Props = {
  /** server が返す順に並べた候補。 */
  tags: readonly AttachedTag[];
  /** ピンを添える固定タグの ID(省くと、どのタグにも添えない)。 */
  pinnedIds?: ReadonlySet<string> | undefined;
  /** 付いているタグ。 */
  selected: readonly AttachedTag[];
  /** タグの変更を送っているか。 */
  isDisabled: boolean;
  /** 検索欄の参照。 */
  searchRef: RefObject<HTMLInputElement | null>;
  /** 選択したタグを付けるか外す。 */
  onChange: (tag: AttachedTag, assigned: boolean) => void;
  /** 新しいタグを作って付ける。 */
  onCreate: (name: string, onAssigned: () => void) => void;
};

/** 上に開いた候補からタグを探して付ける欄。 */
export const TagPicker = ({
  tags,
  pinnedIds,
  selected,
  isDisabled,
  searchRef,
  onChange,
  onCreate,
}: Props): ReactNode => {
  const t = useTranslate();
  const [query, setQuery] = useState("");
  const name = query.trim();
  const ids = new Set(selected.map((tag) => tag.id));

  const choices = tags.filter(
    (tag) => !ids.has(tag.id) && tag.name.includes(name),
  );

  const isValidName = tagName.safeParse(name).success;

  const canCreate = isValidName && !tags.some((tag) => tag.name === name);

  const errorMessage =
    name !== "" && !isValidName ? t("tagManager.invalidName") : undefined;

  const empty =
    choices.length === 0 && !canCreate && errorMessage === undefined;

  const choose = (id: string, chosenName: string): void => {
    searchRef.current?.focus();
    setQuery("");
    onChange({ id, name: chosenName }, true);
  };

  const create = () => {
    searchRef.current?.focus();
    onCreate(name, () => {
      setQuery((current) => (current.trim() === name ? "" : current));
    });
  };

  return (
    <VStack gap={3}>
      <TagSearchField
        errorMessage={errorMessage}
        inputRef={searchRef}
        value={query}
        onChange={setQuery}
      />
      <VStack gap={0}>
        {choices.map((tag) => (
          <TagSuggestion
            key={tag.id}
            id={tag.id}
            name={tag.name}
            detail={undefined}
            pinned={pinnedIds?.has(tag.id) === true}
            isDisabled={isDisabled}
            onPick={choose}
          />
        ))}
        {empty && (
          <Text variant="caption" tone="muted">
            {t("tagEditor.noChoices")}
          </Text>
        )}
        {canCreate && (
          <Button size="sm" isDisabled={isDisabled} onPress={create}>
            <Icon name="plus" size="sm" />
            {t("tagEditor.create", { name })}
          </Button>
        )}
      </VStack>
      {selected.length > 0 && (
        <HStack gap={1}>
          {selected.map((tag) => (
            <RemovableTag
              key={tag.id}
              id={tag.id}
              name={tag.name}
              pinned={pinnedIds?.has(tag.id) === true}
              isDisabled={isDisabled}
              removeLabel={t("tagEditor.unselect", { name: tag.name })}
              focusRef={searchRef}
              onRemove={onChange}
            />
          ))}
        </HStack>
      )}
    </VStack>
  );
};
