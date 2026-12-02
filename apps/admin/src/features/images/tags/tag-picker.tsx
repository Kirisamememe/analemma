import { type ReactNode, useRef, useState } from "react";

import { tagName } from "@analemma/contract";
import { Cluster, Stack, Text } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";

import type { AttachedTag } from "./queries/change-image-tag";
import { RemovableTag } from "./removable-tag";

import { createFieldGuide } from "@/components/forms/logic/field-guide";
import { TagSearchField } from "@/components/images/tags/tag-search-field";
import { TagSuggestion } from "@/components/images/ui/tags/tag-suggestion";
import { useLocale, useTranslate } from "@/i18n/use-translate";

/** 画像に付けるタグの候補と操作。 */
type TagPickerProps = {
  /** server が返す順に並べた候補。 */
  tags: readonly AttachedTag[];
  /** 画像に付いているタグ。 */
  selected: readonly AttachedTag[];
  /** タグの変更を送っているか。 */
  isDisabled: boolean;
  /** 選択したタグを付けるか外す。 */
  onChange: (tag: AttachedTag, assigned: boolean) => void;
  /** 新しいタグを作り、この画像に付ける。 */
  onCreate: (name: string, onAssigned: () => void) => void;
};

/** 上に開いた候補からタグを探して付ける欄。 */
export const TagPicker = ({
  tags,
  selected,
  isDisabled,
  onChange,
  onCreate,
}: TagPickerProps): ReactNode => {
  const t = useTranslate();
  const guide = createFieldGuide(t, useLocale());
  const [query, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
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
    search.current?.focus();
    setQuery("");
    onChange({ id, name: chosenName }, true);
  };

  const create = () => {
    search.current?.focus();
    onCreate(name, () => {
      setQuery((current) => (current.trim() === name ? "" : current));
    });
  };

  return (
    <Stack gap={3}>
      <TagSearchField
        description={guide(tagName)}
        errorMessage={errorMessage}
        inputRef={search}
        value={query}
        onChange={setQuery}
      />
      <Stack gap={0}>
        {choices.map((tag) => (
          <TagSuggestion
            key={tag.id}
            id={tag.id}
            name={tag.name}
            detail={undefined}
            isDisabled={isDisabled}
            onPick={choose}
          />
        ))}
        {empty && (
          <Text variant="caption" tone="muted">
            {t("imageTagEditor.noChoices")}
          </Text>
        )}
        {canCreate && (
          <Button size="sm" isDisabled={isDisabled} onPress={create}>
            <Icon name="plus" size="sm" />
            {t("imageTagEditor.create", { name })}
          </Button>
        )}
      </Stack>
      {selected.length > 0 && (
        <Cluster gap={1}>
          {selected.map((tag) => (
            <RemovableTag
              key={tag.id}
              id={tag.id}
              name={tag.name}
              isDisabled={isDisabled}
              removeLabel={t("imageTagEditor.unselect", { name: tag.name })}
              focusRef={search}
              onRemove={onChange}
            />
          ))}
        </Cluster>
      )}
    </Stack>
  );
};
