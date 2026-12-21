import type { AdminTag } from "@analemma/contract";

import type { TagRow } from "@/features/tags/queries/tags.query";

/** タグの行を、固定タグかどうかを含む管理画面に返すタグにする。 */
export const toAdminTag = ({
  id,
  name,
  pinnedPosition,
}: Pick<TagRow, "id" | "name" | "pinnedPosition">): AdminTag => ({
  id,
  name,
  pinned: pinnedPosition !== null,
});
