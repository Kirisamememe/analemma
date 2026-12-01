import type { ReactNode } from "react";

import { Heading, Stack } from "@analemma/ui/layout";
import {
  ReorderableList,
  TransitionItem,
} from "@analemma/ui/primitives/collections";

import { tagTransitionName } from "@/features/tags/logic/apply-tag-change";
import type { TagEdit } from "@/features/tags/queries/manage-tags";
import { TagRow } from "@/features/tags/tag-row";
import { useTranslate } from "@/i18n/use-translate";
import type { Tag } from "@/queries/tags-query";

type Props = {
  /** 指定順に並べた固定タグ。 */
  tags: readonly Tag[];
  /** 固定・解除・並べ替えを止めているか。 */
  isPinDisabled: boolean;
  /** タグの編集・確認を始める関数。 */
  onEdit: (edit: TagEdit) => void;
  /** タグを固定する関数。 */
  onPin: (id: string) => void;
  /** 固定タグの新しい並びを保存する関数。 */
  onReorder: (tagIds: readonly string[]) => void;
};

/** 固定タグの見出しと、並べ替えられる一覧。 */
export const PinnedTagSection = ({
  tags,
  isPinDisabled,
  onEdit,
  onPin,
  onReorder,
}: Props): ReactNode => {
  const t = useTranslate();
  const title = t("tagManager.pinnedTitle");

  return (
    <Stack as="section" gap={4}>
      <TransitionItem name="tag-section-pinned">
        <Heading level={2}>{title}</Heading>
      </TransitionItem>
      <ReorderableList
        isDisabled={isPinDisabled || tags.length <= 1}
        items={tags.map((tag) => ({
          id: tag.id,
          textValue: tag.name,
          transitionName: tagTransitionName(tag.id),
          children: (
            <TagRow
              id={tag.id}
              name={tag.name}
              pinned={tag.pinned}
              imageCount={tag.imageCount}
              isPinDisabled={isPinDisabled}
              onEdit={onEdit}
              onPin={onPin}
            />
          ),
        }))}
        label={title}
        onReorder={onReorder}
      />
    </Stack>
  );
};
