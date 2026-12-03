import { sql } from "drizzle-orm";
import {
  index,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import { tag } from "@/db/schema/tag";

/** 記事の公開状態(下書き・公開中・非公開)。 */
export const articleStatus = pgEnum("article_status", [
  "draft",
  "published",
  "unpublished",
]);

/** 記事のテーブル。 */
export const article = pgTable(
  "article",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`uuidv7()`),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    datetime: timestamp("datetime", { withTimezone: true }).notNull(),
    coverImageId: uuid("cover_image_id"),
    summary: text("summary"),
    body: text("body").notNull(),
    status: articleStatus("status").notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    index("article_datetime_id_idx").on(
      table.datetime.desc().nullsFirst(),
      table.id.desc().nullsFirst(),
    ),
  ],
);

/** 記事とタグの関連。 */
export const articleTagAssignment = pgTable(
  "article_tag_assignment",
  {
    articleId: uuid("article_id")
      .notNull()
      .references(() => article.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tag.id, { onDelete: "restrict" }),
  },
  (table) => [
    primaryKey({ columns: [table.articleId, table.tagId] }),
    index("article_tag_assignment_tag_article_idx").on(
      table.tagId,
      table.articleId,
    ),
  ],
);
