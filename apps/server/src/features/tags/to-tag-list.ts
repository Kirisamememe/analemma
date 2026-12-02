import type { ContractOutputs } from "@analemma/contract";

import { toDeliveryImagePath } from "@/features/images/delivery/delivery-image-path";
import type { TagListRow } from "@/features/tags/queries/list-tags.query";

/** 管理画面に返すタグの一覧。 */
export type TagList = ContractOutputs["admin"]["tags"]["list"];

/** タグの一覧の行を、タグごとにまとめて管理画面に返す形にする。 */
export const toTagList = (rows: readonly TagListRow[]): TagList => {
  const tags = new Map<string, TagList["tags"][number]>();

  for (const row of rows) {
    const { id, imageId, width } = row;
    let tag = tags.get(id);

    if (!tag) {
      tag = {
        id,
        name: row.name,
        pinned: row.pinnedPosition !== null,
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
