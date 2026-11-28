import { type ReactNode, useState } from "react";

import { useAppContext } from "@/api/app-context";
import { useApiMutation, useApiCache } from "@/api/server-state/server-state";
import { orderByIds } from "@/components/logic/order-by-ids";
import {
  reorderImageTags,
  type TagEdit,
} from "@/features/image-tags/queries/manage-image-tags";
import { TagPrints } from "@/features/images/ui/tags/tag-prints";
import { useTranslate } from "@/i18n/use-translate";
import { type ImageTag, invalidateImageTags } from "@/queries/image-tags-query";
import { Cluster, Stack, Text } from "@/ui/layout";
import { Button } from "@/ui/primitives/button";
import { ActionListRow, ReorderableList } from "@/ui/primitives/collections";
import { useFailureToast } from "@/ui/primitives/overlays";

type Props = {
  /** 管理順のタグ。 */
  tags: readonly ImageTag[];
  /** タグの編集を始める関数。 */
  onEdit: (edit: TagEdit) => void;
};

/** タグの名前、使用枚数と操作を管理順に並べる。 */
export const TagList = ({ tags, onEdit }: Props): ReactNode => {
  const { api } = useAppContext();
  const t = useTranslate();
  const cache = useApiCache();
  const failure = useFailureToast();
  const [pendingOrder, setPendingOrder] = useState<readonly string[]>();

  const order = useApiMutation({
    send: (ids: readonly string[]) => reorderImageTags(api, ids),
    onSuccess: async (result) => {
      await invalidateImageTags(cache);
      setPendingOrder(undefined);

      if (result._tag === "Failed") failure.show(t("tagManager.orderMismatch"));
    },
    onError: () => {
      setPendingOrder(undefined);
      void invalidateImageTags(cache);
      failure.show(t("tagManager.reorderFailed"));
    },
  });

  const reorder = (ids: readonly string[]): void => {
    failure.close();
    setPendingOrder(ids);
    order.mutate(ids);
  };

  return (
    <ReorderableList
      isDisabled={order.isPending}
      label={t("tagManager.tags")}
      onReorder={reorder}
      items={orderByIds(tags, pendingOrder).map((tag) => ({
        id: tag.id,
        textValue: tag.name,
        children: (
          <ActionListRow card>
            <Cluster gap={3}>
              <TagPrints sources={tag.thumbnailUrls} />
              <Stack gap={0}>
                <Text variant="label">{tag.name}</Text>
                <Text variant="caption" tone="muted">
                  {t("tagManager.images", { count: tag.imageCount })}
                </Text>
              </Stack>
            </Cluster>
            <Cluster gap={1}>
              <Button
                size="sm"
                tone="quiet"
                icon="pencil"
                aria-label={t("tagManager.renameTag", { name: tag.name })}
                onPress={() => {
                  onEdit({ kind: "rename", name: tag.name, id: tag.id });
                }}
              />
              {tag.imageCount === 0 && (
                <Button
                  size="sm"
                  tone="quiet"
                  icon="trash-2"
                  aria-label={t("tagManager.deleteTag", { name: tag.name })}
                  onPress={() => {
                    onEdit({ kind: "delete", name: tag.name, id: tag.id });
                  }}
                />
              )}
            </Cluster>
          </ActionListRow>
        ),
      }))}
    />
  );
};
