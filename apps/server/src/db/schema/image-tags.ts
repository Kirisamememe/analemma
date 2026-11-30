import { index, pgTable, primaryKey, uuid } from "drizzle-orm/pg-core";

import { image } from "@/db/schema/image";
import { tag } from "@/db/schema/tag";

/** 画像とタグの関連。 */
export const imageTagAssignment = pgTable(
  "image_tag_assignment",
  {
    imageId: uuid("image_id")
      .notNull()
      .references(() => image.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tag.id, { onDelete: "restrict" }),
  },
  (table) => [
    primaryKey({ columns: [table.imageId, table.tagId] }),
    index("image_tag_assignment_tag_image_idx").on(table.tagId, table.imageId),
  ],
);
