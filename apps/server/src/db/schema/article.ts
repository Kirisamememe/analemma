import { sql } from "drizzle-orm";
import {
  check,
  index,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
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
    slug: text("slug"),
    title: text("title"),
    datetime: timestamp("datetime", { withTimezone: true }),
    coverImageId: uuid("cover_image_id"),
    summary: text("summary"),
    body: text("body").notNull(),
    status: articleStatus("status").notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    check(
      "article_draft_fields_check",
      sql`${table.status} = 'draft' or (${table.slug} is not null and ${table.title} is not null and ${table.datetime} is not null)`,
    ),
    uniqueIndex("article_slug_not_draft_idx")
      .on(table.slug)
      .where(sql`${table.status} <> 'draft'`),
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
