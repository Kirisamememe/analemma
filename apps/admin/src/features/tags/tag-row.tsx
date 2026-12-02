import type { ReactNode } from "react";

import { Cluster, Stack, Text } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { ActionListRow } from "@analemma/ui/primitives/collections";
import { Icon } from "@analemma/ui/primitives/graphics";

import { formatTagUsage } from "./logic/format-tag-usage";
import type { TagEdit } from "./queries/manage-tags";

import { useTranslate } from "@/i18n/use-translate";
import type { Tag } from "@/queries/tags-query";

type TagRowProps = Pick<Tag, "id" | "name" | "imageCount" | "pinned"> & {
  /** この行の編集・確認を始める操作。 */
  onEdit: (edit: TagEdit) => void;
  /** 普通のタグを固定する操作。 */
  onPin: (id: string, name: string) => void;
  /** 固定タグの固定を外す操作。 */
  onUnpin: (id: string, name: string) => void;
  /** 固定・解除の操作を止めているか。 */
  isPinDisabled: boolean;
  /** このタグの固定または解除を送信中か。 */
  isPinPending?: boolean;
  /** 固定・解除ボタンの要素が mount・unmount されたときに呼ぶ関数(focus の移動に使う)。 */
  onPinButtonRef?:
    | ((id: string, element: HTMLButtonElement | null) => void)
    | undefined;
};

/** タグの名前と使用件数を、固定・名前の変更・削除の操作と並べる。 */
export const TagRow = ({
  id,
  name,
  imageCount,
  pinned,
  isPinDisabled,
  isPinPending = false,
  onPinButtonRef,
  onEdit,
  onPin,
  onUnpin,
}: TagRowProps): ReactNode => {
  const t = useTranslate();
  const pinIcon = pinned ? "pin-off" : "pin";
  const pinText = pinned ? t("tagManager.unpin") : t("tagManager.pin");

  const pendingLabel = pinned
    ? t("tagManager.pinning")
    : t("tagManager.unpinning");

  const isPinButtonDisabled = isPinDisabled && !isPinPending;

  const pinButtonRef =
    onPinButtonRef === undefined
      ? undefined
      : (element: HTMLButtonElement | null): void => {
          onPinButtonRef(id, element);
        };

  const pinLabel = pinned
    ? t("tagManager.unpinTag", { name })
    : t("tagManager.pinTag", { name });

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

  const togglePin = (): void => {
    if (pinned) onUnpin(id, name);
    else onPin(id, name);
  };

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
        <Button
          size="sm"
          aria-label={pinLabel}
          isDisabled={isPinButtonDisabled}
          isPending={isPinPending}
          pendingLabel={pendingLabel}
          ref={pinButtonRef}
          onPress={togglePin}
        >
          <Icon name={pinIcon} size="sm" />
          {pinText}
        </Button>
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
