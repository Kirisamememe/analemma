import { memo, type ReactNode } from "react";

import { Cluster, Stack, Text } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";

import { formatTagUsage } from "./logic/format-tag-usage";
import type { TagEdit } from "./queries/manage-tags";
import { TagPinButton } from "./tag-pin-button";

import { ActionListRow } from "@/components/action-list/ui/action-list-row";
import { useTranslate } from "@/i18n/use-translate";
import type { Tag } from "@/queries/tags-query";

type TagRowProps = Pick<Tag, "id" | "name" | "imageCount" | "pinned"> & {
  /** この行の編集・確認を始める操作。 */
  onEdit: (edit: TagEdit) => void;
  /** 普通のタグを固定する操作。 */
  onPin: (id: string, name: string) => void;
  /** 固定タグの固定を外す操作。 */
  onUnpin: (id: string, name: string) => void;
  /** 固定・解除ボタンの要素が mount・unmount されたときに呼ぶ関数(focus の移動に使う)。 */
  onPinButtonRef?:
    | ((id: string, element: HTMLButtonElement | null) => void)
    | undefined;
};

const TagRowContent = ({
  id,
  name,
  imageCount,
  pinned,
  onPinButtonRef,
  onEdit,
  onPin,
  onUnpin,
}: TagRowProps): ReactNode => {
  const t = useTranslate();

  const usage = formatTagUsage({
    entries: [
      {
        label: t("tagManager.usageImages", { count: imageCount }),
        count: imageCount,
      },
    ],
    separator: t("tagManager.usageSeparator"),
    unusedLabel: t("tagManager.unusedLabel"),
  });

  const isFramed = !pinned;

  return (
    <ActionListRow card={pinned} framed={isFramed}>
      <Stack gap={1}>
        <Text as="span" variant="label">
          {name}
        </Text>
        <Text variant="caption" tone="muted">
          {usage}
        </Text>
      </Stack>
      <Cluster gap={2}>
        <TagPinButton
          id={id}
          name={name}
          pinned={pinned}
          onPin={onPin}
          onPinButtonRef={onPinButtonRef}
          onUnpin={onUnpin}
        />
        <Button
          size="sm"
          icon="pencil"
          aria-label={t("tagManager.renameTag", { name })}
          onPress={() => {
            onEdit({ kind: "rename", name, id });
          }}
        />
        {imageCount === 0 && (
          <Button
            size="sm"
            tone="danger"
            icon="trash-2"
            aria-label={t("tagManager.deleteTag", { name })}
            onPress={() => {
              onEdit({ kind: "delete", name, id });
            }}
          />
        )}
      </Cluster>
    </ActionListRow>
  );
};

/** タグの名前と使用件数を、固定・名前の変更・削除の操作と並べる。 */
export const TagRow = memo(TagRowContent);
