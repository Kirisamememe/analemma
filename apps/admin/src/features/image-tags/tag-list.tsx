import type { ReactNode } from "react";

import { ActionList } from "@analemma/ui/primitives/collections";

import { TagRow } from "./tag-row";

import type { TagEdit } from "@/features/image-tags/queries/manage-image-tags";
import type { ImageTag } from "@/queries/image-tags-query";

type Props = {
  /** server が返す順のタグ。 */
  tags: readonly ImageTag[];
  /** タグの編集を始める関数。 */
  onEdit: (edit: TagEdit) => void;
};

/** タグの名前、使用枚数と操作を、server が返す順に並べる。 */
export const TagList = ({ tags, onEdit }: Props): ReactNode => (
  <ActionList>
    {tags.map((tag) => (
      <li key={tag.id}>
        <TagRow
          id={tag.id}
          name={tag.name}
          imageCount={tag.imageCount}
          first={tag.thumbnailUrls[0]}
          second={tag.thumbnailUrls[1]}
          onEdit={onEdit}
        />
      </li>
    ))}
  </ActionList>
);
