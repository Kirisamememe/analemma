import { type ReactNode, useState } from "react";

import { ReorderableList } from "@analemma/ui/primitives/collections";
import { useFailureToast } from "@analemma/ui/primitives/overlays";

import { TagRow } from "./tag-row";

import { useAppContext } from "@/api/app-context";
import { useApiMutation, useApiCache } from "@/api/server-state/server-state";
import { orderByIds } from "@/components/logic/order-by-ids";
import {
  reorderImageTags,
  type TagEdit,
} from "@/features/image-tags/queries/manage-image-tags";
import { useTranslate } from "@/i18n/use-translate";
import { type ImageTag, invalidateImageTags } from "@/queries/image-tags-query";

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
          <TagRow
            id={tag.id}
            name={tag.name}
            imageCount={tag.imageCount}
            first={tag.thumbnailUrls[0]}
            second={tag.thumbnailUrls[1]}
            onEdit={onEdit}
          />
        ),
      }))}
    />
  );
};
