import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";
import { ReorderableList } from "@analemma/ui/primitives/collections";
import { Heading } from "@analemma/ui/typography";

import { TransitionItem } from "@/components/action-list/ui/transition-item";
import { tagTransitionName } from "@/features/tags/logic/apply-tag-change";
import {
  formatTagUsage,
  totalUsage,
} from "@/features/tags/logic/format-tag-usage";
import type {
  TagEdit,
  TagWithUsage,
} from "@/features/tags/queries/manage-tags";
import { TagRow } from "@/features/tags/tag-row";
import { useTranslate } from "@/i18n/use-translate";

type Props = {
  /** 指定順に並べた固定タグ。 */
  tags: readonly TagWithUsage[];
  /** 並べ替えを止めているか。 */
  isPinDisabled: boolean;
  /** タグの編集・確認を始める関数。 */
  onEdit: (edit: TagEdit) => void;
  /** タグを固定する関数。 */
  onPin: (id: string, name: string) => void;
  /** 固定タグの固定を外す関数。 */
  onUnpin: (id: string, name: string) => void;
  /** 固定タグの新しい並びを保存する関数。 */
  onReorder: (tagIds: readonly string[]) => void;
};

/** 固定タグの見出しと、並べ替えられる一覧。 */
export const PinnedTagSection = ({
  tags,
  isPinDisabled,
  onEdit,
  onPin,
  onUnpin,
  onReorder,
}: Props): ReactNode => {
  const t = useTranslate();
  const title = t("tagManager.pinnedTitle");

  return (
    <VStack as="section" gap={4}>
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
              usage={formatTagUsage(t, tag.usage)}
              isUnused={totalUsage(tag.usage) === 0}
              onEdit={onEdit}
              onPin={onPin}
              onUnpin={onUnpin}
            />
          ),
        }))}
        label={title}
        onReorder={onReorder}
      />
    </VStack>
  );
};
