import { type ReactNode, useRef } from "react";

import { HStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Popover } from "@analemma/ui/primitives/overlays";

import { RemovableTag } from "./removable-tag";
import { TagPicker } from "./tag-picker";
import { TagPopoverBody } from "./ui/tag-popover-body";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { QueryContent } from "@/components/query-content";
import { RefreshFailureNotice } from "@/components/states/refresh-failure-notice";
import { useTranslate } from "@/i18n/use-translate";
import { type AttachedTag, loadTags, tagsQueryKey } from "@/queries/tags-query";

const QUERY_KEYS = [tagsQueryKey()];

/** タグを付け外しする欄に渡す値。 */
type Props = {
  /** 付いているタグ。 */
  selected: readonly AttachedTag[];
  /** 付け外しを止めるか。 */
  isReadOnly: boolean;
  /** 付け外しを送っているか。 */
  isPending: boolean;
  /** 候補を出す Popover の名前。 */
  title: string;
  /** タグを外すボタンの名前を作る関数。 */
  removeLabel: (name: string) => string;
  /** 候補を暗い面に出すか。 */
  dark?: boolean;
  /** 固定タグにピンを添えるか。 */
  marksPinned?: boolean;
  /** タグを付けるか外す。 */
  onChange: (tag: AttachedTag, assigned: boolean) => void;
  /** 新しいタグを作って付ける。 */
  onCreate: (name: string, onAssigned: () => void) => void;
};

/** タグを付ける入口と、付けたタグを server が返す順に並べる。 */
export const TagEditor = ({
  selected,
  isReadOnly,
  isPending,
  title,
  removeLabel,
  dark = false,
  marksPinned = false,
  onChange,
  onCreate,
}: Props): ReactNode => {
  const t = useTranslate();
  const add = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const { api } = useAppContext();

  const query = useApiQuery({
    key: tagsQueryKey(),
    load: () => loadTags(api),
  });

  const catalog = query._tag === "Loaded" ? query.data.tags : [];
  const ids = new Set(selected.map((tag) => tag.id));

  const assigned = [
    ...catalog.filter((tag) => ids.has(tag.id)),
    ...selected.filter((tag) => !catalog.some(({ id }) => id === tag.id)),
  ];

  const pinnedIds = marksPinned
    ? new Set(catalog.filter(({ pinned }) => pinned).map(({ id }) => id))
    : undefined;

  const disabled = isReadOnly || isPending;

  const addButton = (
    <Button
      ref={add}
      isDisabled={isReadOnly}
      size="sm"
      rounded="full"
      tone="secondary"
      aria-label={t("tagEditor.add")}
    >
      <Icon name="plus" />
    </Button>
  );

  return (
    <HStack align="start" gap={2}>
      <Popover
        dark={dark}
        label={title}
        placement="top start"
        shouldFlip={false}
        trigger={addButton}
        width="md"
      >
        <TagPopoverBody label={title}>
          <RefreshFailureNotice
            keys={QUERY_KEYS}
            onRestoreFocus={() => {
              search.current?.focus();
            }}
          />
          <QueryContent
            query={query}
            loading="list"
            failedTitle={t("tagEditor.loadFailed")}
            level={3}
          >
            {({ tags }) => (
              <TagPicker
                tags={tags}
                pinnedIds={pinnedIds}
                selected={assigned}
                isDisabled={disabled}
                searchRef={search}
                onChange={onChange}
                onCreate={onCreate}
              />
            )}
          </QueryContent>
        </TagPopoverBody>
      </Popover>
      {assigned.map((tag) => (
        <RemovableTag
          key={tag.id}
          id={tag.id}
          name={tag.name}
          pinned={pinnedIds?.has(tag.id) === true}
          isDisabled={disabled}
          removeLabel={removeLabel(tag.name)}
          focusRef={add}
          onRemove={onChange}
        />
      ))}
    </HStack>
  );
};
