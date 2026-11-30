import type { ContractOutputs } from "@analemma/contract";

import { toDeliveryImagePath } from "@/features/images/delivery/delivery-image-path";
import { listTagRows } from "@/features/tags/queries/list-tags.query";
import { adminProcedures } from "@/procedures";

type Tag = ContractOutputs["admin"]["tags"]["list"]["tags"][number];

/** 固定タグを先に、普通のタグを画像の件数の多い順に並べてタグを返す procedure。 */
export const listTags = adminProcedures.tags.list.handler(
  async ({ context }) => {
    const tags = new Map<string, Tag>();

    for (const row of await listTagRows(context.db)) {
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
  },
);
