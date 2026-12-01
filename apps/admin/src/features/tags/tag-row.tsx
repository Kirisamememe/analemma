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
  onPin: (id: string) => void;
  /** 固定・解除の操作を止めているか。 */
  isPinDisabled: boolean;
};

/** タグの名前と使用件数を、固定・名前の変更・削除の操作と並べる。 */
export const TagRow = ({
  id,
  name,
  imageCount,
  pinned,
  isPinDisabled,
  onEdit,
  onPin,
}: TagRowProps): ReactNode => {
  const t = useTranslate();
  const pinIcon = pinned ? "pin-off" : "pin";
  const pinText = pinned ? t("tagManager.unpin") : t("tagManager.pin");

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
    if (pinned) onEdit({ kind: "unpin", id, name });
    else onPin(id);
  };

  return (
    <ActionListRow card={pinned}>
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
          isDisabled={isPinDisabled}
          onPress={togglePin}
        >
          <Icon name={pinIcon} size="sm" />
          {pinText}
        </Button>
        <Button
          size="sm"
          aria-label={t("tagManager.renameTag", { name })}
          onPress={() => {
            onEdit({ kind: "rename", name, id });
          }}
        >
          {t("tagManager.renameAction")}
        </Button>
        {imageCount === 0 && (
          <Button
            size="sm"
            tone="danger"
            aria-label={t("tagManager.deleteTag", { name })}
            onPress={() => {
              onEdit({ kind: "delete", name, id });
            }}
          >
            {t("tagManager.deleteAction")}
          </Button>
        )}
      </Cluster>
    </ActionListRow>
  );
};
