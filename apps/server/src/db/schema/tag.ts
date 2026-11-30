import { sql } from "drizzle-orm";
import { integer, pgTable, text, uuid } from "drizzle-orm/pg-core";

/** 素材に付けるタグ。 */
export const tag = pgTable("tag", {
  id: uuid("id")
    .primaryKey()
    .default(sql`uuidv7()`),
  name: text("name").notNull().unique(),
  pinnedPosition: integer("pinned_position"),
});
