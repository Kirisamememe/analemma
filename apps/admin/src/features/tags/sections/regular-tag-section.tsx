import type { ReactNode } from "react";

import { Heading, Stack } from "@analemma/ui/layout";
import {
  ActionList,
  TransitionItem,
} from "@analemma/ui/primitives/collections";

import { tagTransitionName } from "@/features/tags/logic/apply-tag-change";
import type { TagEdit } from "@/features/tags/queries/manage-tags";
import { TagRow } from "@/features/tags/tag-row";
import { useTranslate } from "@/i18n/use-translate";
import type { Tag } from "@/queries/tags-query";

type Props = {
  /** 素材の型ごとの使用件数の多い順に並べた普通のタグ。 */
  tags: readonly Tag[];
  /** 見出しを出すか(固定タグがあるときだけ出す)。 */
  showHeading: boolean;
  /** 固定・解除の操作を止めているか。 */
  isPinDisabled: boolean;
  /** 固定または解除を送信中のタグの ID。 */
  pendingTagId?: string | undefined;
  /** タグの編集・確認を始める関数。 */
  onEdit: (edit: TagEdit) => void;
  /** タグを固定する関数。 */
  onPin: (id: string, name: string) => void;
  /** 固定タグの固定を外す関数。 */
  onUnpin: (id: string, name: string) => void;
  /** 普通のタグの固定ボタンが mount・unmount されたときに呼ぶ関数。 */
  onRegularPinRef: (id: string, element: HTMLButtonElement | null) => void;
};

/** 普通のタグの一覧。 */
export const RegularTagSection = ({
  tags,
  showHeading,
  isPinDisabled,
  pendingTagId,
  onEdit,
  onPin,
  onUnpin,
  onRegularPinRef,
}: Props): ReactNode => {
  const t = useTranslate();

  return (
    <Stack as="section" gap={4}>
      {showHeading && (
        <TransitionItem name="tag-section-regular">
          <Heading level={2}>{t("tagManager.regularTitle")}</Heading>
        </TransitionItem>
      )}
      <ActionList card>
        {tags.map((tag) => (
          <TransitionItem as="li" key={tag.id} name={tagTransitionName(tag.id)}>
            <TagRow
              id={tag.id}
              name={tag.name}
              pinned={tag.pinned}
              imageCount={tag.imageCount}
              isPinDisabled={isPinDisabled}
              isPinPending={pendingTagId === tag.id}
              onPinButtonRef={onRegularPinRef}
              onEdit={onEdit}
              onPin={onPin}
              onUnpin={onUnpin}
            />
          </TransitionItem>
        ))}
      </ActionList>
    </Stack>
  );
};
