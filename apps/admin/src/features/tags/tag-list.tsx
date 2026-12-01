import type { ReactNode } from "react";

import { Stack } from "@analemma/ui/layout";

import type { TagEdit } from "@/features/tags/queries/manage-tags";
import { PinnedTagSection } from "@/features/tags/sections/pinned-tag-section";
import { RegularTagSection } from "@/features/tags/sections/regular-tag-section";
import type { Tag } from "@/queries/tags-query";

type Props = {
  /** server が返す順のタグ。 */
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

/** 固定タグと普通のタグを分けて並べる。 */
export const TagList = ({
  tags,
  isPinDisabled,
  onEdit,
  onPin,
  onReorder,
}: Props): ReactNode => {
  const pinned = tags.filter((tag) => tag.pinned);
  const regular = tags.filter((tag) => !tag.pinned);

  if (pinned.length === 0) {
    return (
      <RegularTagSection
        isPinDisabled={isPinDisabled}
        onEdit={onEdit}
        onPin={onPin}
        showHeading={false}
        tags={regular}
      />
    );
  }

  if (regular.length === 0) {
    return (
      <PinnedTagSection
        isPinDisabled={isPinDisabled}
        onEdit={onEdit}
        onPin={onPin}
        onReorder={onReorder}
        tags={pinned}
      />
    );
  }

  return (
    <Stack gap={8}>
      <PinnedTagSection
        isPinDisabled={isPinDisabled}
        onEdit={onEdit}
        onPin={onPin}
        onReorder={onReorder}
        tags={pinned}
      />
      <RegularTagSection
        isPinDisabled={isPinDisabled}
        onEdit={onEdit}
        onPin={onPin}
        showHeading
        tags={regular}
      />
    </Stack>
  );
};
