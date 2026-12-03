import { expect, test } from "bun:test";
import { asc } from "drizzle-orm";
import { cp, mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { tagName } from "@analemma/contract";

import { migrateDatabase } from "@/db/migrate-database";
import { MIGRATIONS_FOLDER } from "@/db/read-migrations";
import { article, articleTagAssignment } from "@/db/schema/article";
import { image } from "@/db/schema/image";
import { imageTagAssignment } from "@/db/schema/image-tags";
import { tag } from "@/db/schema/tag";
import { createTestDatabase } from "@/platform/test-database/create-test-database";
import { toTestDatabaseTarget } from "@/platform/test-database/to-test-database-target";
import { TEST_NOW } from "@/test-client";

const logger = { write: () => undefined };

test("16文字を超えるタグ名を16文字に切り詰め、重複したタグの関連を引き継ぐこと", async () => {
  await using stack = new AsyncDisposableStack();

  const beforeFolder = await mkdtemp(
    join(tmpdir(), "analemma-before-truncate-tags-"),
  );

  stack.defer(async () => rm(beforeFolder, { recursive: true, force: true }));

  const entries = (await readdir(MIGRATIONS_FOLDER)).toSorted();

  const targetEntry = entries.find((name) =>
    name.endsWith("_truncate-tag-names"),
  );

  expect(targetEntry).toBeDefined();

  for (const entry of entries) {
    if (entry === targetEntry) break;

    await cp(join(MIGRATIONS_FOLDER, entry), join(beforeFolder, entry), {
      recursive: true,
    });
  }

  await using database = await createTestDatabase({
    logger,
    template: "template0",
  });
  const target = toTestDatabaseTarget(database.name);

  await migrateDatabase({ target, logger, migrationsFolder: beforeFolder });

  const imageA = crypto.randomUUID();
  const imageB = crypto.randomUUID();
  const articleA = crypto.randomUUID();
  const articleB = crypto.randomUUID();

  await database.db.insert(image).values([
    {
      id: imageA,
      status: "published",
      publishedAt: TEST_NOW,
      createdAt: TEST_NOW,
      updatedAt: TEST_NOW,
    },
    {
      id: imageB,
      status: "published",
      publishedAt: TEST_NOW,
      createdAt: TEST_NOW,
      updatedAt: TEST_NOW,
    },
  ]);

  await database.db.insert(article).values([
    {
      id: articleA,
      slug: "article-a",
      title: "記事A",
      date: "2026-12-01",
      body: "本文",
      createdAt: TEST_NOW,
      updatedAt: TEST_NOW,
    },
    {
      id: articleB,
      slug: "article-b",
      title: "記事B",
      date: "2026-12-02",
      body: "本文",
      createdAt: TEST_NOW,
      updatedAt: TEST_NOW,
    },
  ]);

  const ids = {
    short: "019b0000-0000-7000-8000-000000000001",
    exact: "019b0000-0000-7000-8000-000000000002",
    long: "019b0000-0000-7000-8000-000000000003",
    asciiSpace: "019b0000-0000-7000-8000-000000000004",
    wideSpace: "019b0000-0000-7000-8000-000000000005",
    collidesWithExact: "019b0000-0000-7000-8000-000000000006",
    pairUnpinned: "019b0000-0000-7000-8000-000000000007",
    pairPinned: "019b0000-0000-7000-8000-000000000008",
    emoji: "019b0000-0000-7000-8000-000000000009",
  };

  await database.db.insert(tag).values([
    { id: ids.short, name: "山", pinnedPosition: null },
    { id: ids.exact, name: "0123456789abcdef", pinnedPosition: null },
    {
      id: ids.long,
      name: "あいうえおかきくけこさしすせそたちつ",
      pinnedPosition: null,
    },
    { id: ids.asciiSpace, name: "123456789012345 extra", pinnedPosition: null },
    { id: ids.wideSpace, name: "ABCDEFGHIJKLMNO　extra", pinnedPosition: null },
    {
      id: ids.collidesWithExact,
      name: "0123456789abcdefextra",
      pinnedPosition: 1,
    },
    { id: ids.pairUnpinned, name: "abcdefghijklmnop1", pinnedPosition: null },
    { id: ids.pairPinned, name: "abcdefghijklmnop2", pinnedPosition: 2 },
    { id: ids.emoji, name: "🌅🌄🌠🌌🌍🌎🌏🌐🌑", pinnedPosition: null },
  ]);

  await database.db.insert(imageTagAssignment).values([
    { imageId: imageA, tagId: ids.exact },
    { imageId: imageA, tagId: ids.collidesWithExact },
    { imageId: imageB, tagId: ids.collidesWithExact },
    { imageId: imageA, tagId: ids.long },
    { imageId: imageB, tagId: ids.pairUnpinned },
  ]);

  await database.db.insert(articleTagAssignment).values([
    { articleId: articleA, tagId: ids.exact },
    { articleId: articleA, tagId: ids.collidesWithExact },
    { articleId: articleB, tagId: ids.collidesWithExact },
    { articleId: articleA, tagId: ids.long },
    { articleId: articleB, tagId: ids.pairUnpinned },
  ]);

  const { added } = await migrateDatabase({
    target,
    logger,
    migrationsFolder: MIGRATIONS_FOLDER,
  });

  expect(added).toBe(1);

  const tags = await database.db.select().from(tag).orderBy(asc(tag.id));

  expect(tags).toEqual([
    { id: ids.short, name: "山", pinnedPosition: null },
    { id: ids.exact, name: "0123456789abcdef", pinnedPosition: 1 },
    {
      id: ids.long,
      name: "あいうえおかきくけこさしすせそた",
      pinnedPosition: null,
    },
    { id: ids.asciiSpace, name: "123456789012345", pinnedPosition: null },
    { id: ids.wideSpace, name: "ABCDEFGHIJKLMNO", pinnedPosition: null },
    { id: ids.pairPinned, name: "abcdefghijklmnop", pinnedPosition: 2 },
    { id: ids.emoji, name: "🌅🌄🌠🌌🌍🌎🌏🌐", pinnedPosition: null },
  ]);

  for (const row of tags) {
    expect(tagName.safeParse(row.name).success).toBe(true);
  }

  const imageAssignments = await database.db
    .select()
    .from(imageTagAssignment)
    .orderBy(asc(imageTagAssignment.tagId), asc(imageTagAssignment.imageId));

  expect(imageAssignments).toEqual(
    [
      { imageId: imageA, tagId: ids.exact },
      { imageId: imageB, tagId: ids.exact },
      { imageId: imageA, tagId: ids.long },
      { imageId: imageB, tagId: ids.pairPinned },
    ].toSorted(
      (left, right) =>
        left.tagId.localeCompare(right.tagId) ||
        left.imageId.localeCompare(right.imageId),
    ),
  );

  const articleAssignments = await database.db
    .select()
    .from(articleTagAssignment)
    .orderBy(
      asc(articleTagAssignment.tagId),
      asc(articleTagAssignment.articleId),
    );

  expect(articleAssignments).toEqual(
    [
      { articleId: articleA, tagId: ids.exact },
      { articleId: articleB, tagId: ids.exact },
      { articleId: articleA, tagId: ids.long },
      { articleId: articleB, tagId: ids.pairPinned },
    ].toSorted(
      (left, right) =>
        left.tagId.localeCompare(right.tagId) ||
        left.articleId.localeCompare(right.articleId),
    ),
  );
});
