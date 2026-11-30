import type { ReactNode } from "react";

import { Cluster, Stack, Text } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { ActionListRow } from "@analemma/ui/primitives/collections";

import type { TagEdit } from "./queries/manage-image-tags";

import { TagPrints } from "@/features/images/ui/tags/tag-prints";
import { useTranslate } from "@/i18n/use-translate";
import type { ImageTag } from "@/queries/image-tags-query";

type TagRowProps = Pick<ImageTag, "id" | "name" | "imageCount"> & {
  /** この行の編集を始める操作。 */
  onEdit: (edit: TagEdit) => void;
  /** 1枚目のサムネイルのURL。 */
  first: string | undefined;
  /** 2枚目のサムネイルのURL。 */
  second: string | undefined;
};

/** タグの使用枚数と写真を、名前の変更・削除の操作と並べる。 */
export const TagRow = ({
  id,
  name,
  imageCount,
  first,
  second,
  onEdit,
}: TagRowProps): ReactNode => {
  const t = useTranslate();
  const previews = [first, second].filter((url) => url !== undefined);

  return (
    <ActionListRow card>
      <Cluster gap={3}>
        <TagPrints sources={previews} />
        <Stack gap={0}>
          <Text variant="label">{name}</Text>
          <Text variant="caption" tone="muted">
            {t("tagManager.images", { count: imageCount })}
          </Text>
        </Stack>
      </Cluster>
      <Cluster gap={1}>
        <Button
          size="sm"
          tone="quiet"
          icon="pencil"
          aria-label={t("tagManager.renameTag", { name })}
          onPress={() => {
            onEdit({ kind: "rename", name, id });
          }}
        />
        {imageCount === 0 && (
          <Button
            size="sm"
            tone="quiet"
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
