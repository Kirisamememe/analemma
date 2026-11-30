import { sql } from "drizzle-orm";
import {
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import { kind } from "@/db/schema/kind";

/** ページモジュールのテーブル。 */
export const pageModule = pgTable(
  "page_module",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`uuidv7()`),
    kind: text("kind")
      .notNull()
      .references(() => kind.name),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    content: jsonb("content").notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("page_module_kind_idx").on(table.kind)],
);
