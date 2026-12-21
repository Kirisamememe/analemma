import type { ContractOutputs } from "@analemma/contract";

import { toDeliveryImagePath } from "@/features/images/delivery/delivery-image-path";
import type { TagUsageRow } from "@/features/images/reading/queries/tag-usage.query";
import { toAdminTag } from "@/features/tags/to-admin-tag";

/** 管理画面に返すタグの一覧。 */
export type TagUsageList = ContractOutputs["admin"]["tags"]["list"];

/** タグごとの画像の使用枚数とサムネイルの行を、タグごとにまとめて管理画面に返す形にする。 */
export const toTagUsageList = (rows: readonly TagUsageRow[]): TagUsageList => {
  const tags = new Map<string, TagUsageList["tags"][number]>();

  for (const row of rows) {
    const { id, imageId, width } = row;
    let tag = tags.get(id);

    if (!tag) {
      tag = {
        ...toAdminTag(row),
        imageCount: row.imageCount,
        thumbnailUrls: [],
      };
      tags.set(id, tag);
    }

    if (imageId !== null && width !== null) {
      tag.thumbnailUrls.push(toDeliveryImagePath(imageId, width));
    }
  }

  return { tags: [...tags.values()] };
};
