import { type ReactNode, useRef, useState } from "react";

import type { PhotoTag } from "./queries/change-photo-tag";

import { AssignedTag } from "@/features/images/ui/tags/assigned-tag";
import { TagSuggestion } from "@/features/images/ui/tags/tag-suggestion";
import { useTranslate } from "@/i18n/use-translate";
import { Cluster, Stack, Text } from "@/ui/layout";
import { Button } from "@/ui/primitives/button";
import { TextField } from "@/ui/primitives/form-fields";
import { Icon } from "@/ui/primitives/graphics";

/** 写真に付けるタグの候補と操作。 */
type TagPickerProps = {
  /** 管理者が決めた順に並べた候補。 */
  tags: readonly PhotoTag[];
  /** 写真に付いているタグ。 */
  selected: readonly PhotoTag[];
  /** タグの変更を送っているか。 */
  isDisabled: boolean;
  /** 選択したタグを付けるか外す。 */
  onChange: (tag: PhotoTag, assigned: boolean) => void;
  /** 新しいタグを作り、この写真に付ける。 */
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
  const [query, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const name = query.trim();
  const ids = new Set(selected.map((tag) => tag.id));

  const choices = tags.filter(
    (tag) => !ids.has(tag.id) && tag.name.includes(name),
  );

  const canCreate = name !== "" && !tags.some((tag) => tag.name === name);

  const empty = choices.length === 0 && !canCreate;

  const resetSearch = (): void => {
    search.current?.focus();
    setQuery("");
  };

  const create = () => {
    search.current?.focus();
    onCreate(name, () => {
      setQuery((current) => (current.trim() === name ? "" : current));
    });
  };

  return (
    <Stack gap={3}>
      <TextField
        label={t("photoTags.search")}
        name="tag-query"
        inputRef={search}
        maxLength={200}
        placeholder={t("photoTags.placeholder")}
        value={query}
        onChange={setQuery}
      />
      <Stack gap={0}>
        {choices.map((tag) => (
          <TagSuggestion
            key={tag.id}
            name={tag.name}
            detail={undefined}
            isDisabled={isDisabled}
            onPick={() => {
              resetSearch();
              onChange(tag, true);
            }}
          />
        ))}
        {empty && (
          <Text variant="caption" tone="muted">
            {t("photoTags.noChoices")}
          </Text>
        )}
        {canCreate && (
          <Button size="sm" isDisabled={isDisabled} onPress={create}>
            <Icon name="plus" size="sm" />
            {t("photoTags.create", { name })}
          </Button>
        )}
      </Stack>
      {selected.length > 0 && (
        <Cluster gap={1}>
          {selected.map((tag) => (
            <AssignedTag
              key={tag.id}
              name={tag.name}
              isDisabled={isDisabled}
              removeLabel={t("photoTags.unselect", { name: tag.name })}
              onRemove={() => {
                search.current?.focus();
                onChange(tag, false);
              }}
            />
          ))}
        </Cluster>
      )}
    </Stack>
  );
};
