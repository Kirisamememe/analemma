import type { ReactNode } from "react";

import { Stack } from "@analemma/ui/layout";

import type { TagEdit } from "@/features/tags/queries/manage-tags";
import { PinnedTagSection } from "@/features/tags/sections/pinned-tag-section";
import { RegularTagSection } from "@/features/tags/sections/regular-tag-section";
import type { Tag } from "@/queries/tags-query";

type Props = {
  /** 表示用の順に並べたタグ(送信中の固定・解除・並べ替えを含む)。 */
  tags: readonly Tag[];
  /** 固定・解除・並べ替えを止めているか。 */
  isPinDisabled: boolean;
  /** 固定または解除を送信中のタグの ID。 */
  pendingTagId?: string | undefined;
  /** タグの編集・確認を始める関数。 */
  onEdit: (edit: TagEdit) => void;
  /** タグを固定する関数。 */
  onPin: (id: string, name: string) => void;
  /** 固定タグの固定を外す関数。 */
  onUnpin: (id: string, name: string) => void;
  /** 固定タグの解除ボタンが mount・unmount されたときに呼ぶ関数。 */
  onPinnedRef: (id: string, element: HTMLButtonElement | null) => void;
  /** 普通のタグの固定ボタンが mount・unmount されたときに呼ぶ関数。 */
  onRegularPinRef: (id: string, element: HTMLButtonElement | null) => void;
  /** 固定タグの新しい並びを保存する関数。 */
  onReorder: (tagIds: readonly string[]) => void;
};

/** 固定タグと普通のタグを分けて並べる。 */
export const TagList = ({
  tags,
  isPinDisabled,
  pendingTagId,
  onEdit,
  onPin,
  onUnpin,
  onPinnedRef,
  onRegularPinRef,
  onReorder,
}: Props): ReactNode => {
  const pinned = tags.filter((tag) => tag.pinned);
  const regular = tags.filter((tag) => !tag.pinned);
  const hasPinned = pinned.length > 0;
  const hasRegular = regular.length > 0;

  return (
    <Stack gap={8}>
      {hasPinned && (
        <PinnedTagSection
          isPinDisabled={isPinDisabled}
          onEdit={onEdit}
          onPin={onPin}
          onPinnedRef={onPinnedRef}
          onReorder={onReorder}
          onUnpin={onUnpin}
          pendingTagId={pendingTagId}
          tags={pinned}
        />
      )}
      {hasRegular && (
        <RegularTagSection
          isPinDisabled={isPinDisabled}
          onEdit={onEdit}
          onPin={onPin}
          onRegularPinRef={onRegularPinRef}
          onUnpin={onUnpin}
          pendingTagId={pendingTagId}
          showHeading={hasPinned}
          tags={regular}
        />
      )}
    </Stack>
  );
};
