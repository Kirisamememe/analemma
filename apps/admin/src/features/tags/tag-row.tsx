import { memo, type ReactNode } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Text } from "@analemma/ui/typography";

import type { TagEdit, TagWithUsage } from "./queries/manage-tags";
import { TagPinButton } from "./tag-pin-button";

import { ActionListRow } from "@/components/action-list/ui/action-list-row";
import { useTranslate } from "@/i18n/use-translate";

type Props = Pick<TagWithUsage, "id" | "name" | "pinned"> & {
  /** 使用件数の内訳を表す文言。 */
  usage: string;
  /** どこにも使っていないか。 */
  isUnused: boolean;
  /** この行の編集・確認を始める操作。 */
  onEdit: (edit: TagEdit) => void;
  /** 普通のタグを固定する操作。 */
  onPin: (id: string, name: string) => void;
  /** 固定タグの固定を外す操作。 */
  onUnpin: (id: string, name: string) => void;
};

const TagRowContent = ({
  id,
  name,
  usage,
  isUnused,
  pinned,
  onEdit,
  onPin,
  onUnpin,
}: Props): ReactNode => {
  const t = useTranslate();

  return (
    <ActionListRow framed={!pinned}>
      <VStack gap={1}>
        <Text as="span" variant="label">
          {name}
        </Text>
        <Text variant="caption" tone="muted">
          {usage}
        </Text>
      </VStack>
      <HStack gap={2}>
        <TagPinButton
          id={id}
          name={name}
          pinned={pinned}
          onPin={onPin}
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
        {isUnused && (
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
      </HStack>
    </ActionListRow>
  );
};

/** タグの名前と使用件数を、固定・名前の変更・削除の操作と並べる。 */
export const TagRow = memo(TagRowContent);
