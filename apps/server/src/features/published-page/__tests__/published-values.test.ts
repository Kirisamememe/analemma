import { expect, test } from "bun:test";

import type { KindDefinitionInput } from "@analemma/contract";

import { image } from "@/db/schema/image";
import { openDatabase } from "@/platform/database";
import { toTestDatabaseTarget } from "@/platform/test-database/to-test-database-target";
import {
  type TestClient,
  createTestClient,
  prepareTestKinds,
  TEST_NOW,
} from "@/test-client";

const home: KindDefinitionInput = {
  name: "home",
  label: "ホーム",
  fields: [
    { type: "image", key: "cover", label: "表紙" },
    { type: "articleCollection", key: "notes", label: "手記" },
  ],
};

const createImages = async (
  server: TestClient,
): Promise<Record<"visible" | "hidden", string>> => {
  const ids = { visible: crypto.randomUUID(), hidden: crypto.randomUUID() };
  const dates = { createdAt: TEST_NOW, updatedAt: TEST_NOW };

  await using connection = openDatabase({
    target: toTestDatabaseTarget(server.databaseName),
    logger: { write: () => undefined },
  });

  await connection.db.insert(image).values([
    { id: ids.visible, ...dates, status: "published", publishedAt: TEST_NOW },
    { id: ids.hidden, ...dates, status: "unpublished" },
  ]);

  return ids;
};

const createNotes = async (
  { client: { admin } }: TestClient,
  {
    count,
    coverImageId,
  }: Record<"count", number> & Record<"coverImageId", string>,
): Promise<string> => {
  const tag = await admin.tags.create({ name: "手記" });

  await admin.tags.pin({ id: tag.id });

  for (const day of Array.from({ length: count }, (_, index) => index + 1)) {
    const { id } = await admin.articles.create({
      slug: `note-${String(day)}`,
      title: `手記 ${String(day)}`,
      datetime: `2026-01-0${String(day)}T00:00:00.000Z`,
      coverImageId,
      summary: null,
      body: "本文",
    });

    await admin.articles.addTag({ id, tagId: tag.id });
    await admin.articles.publish({ id });
  }

  return tag.id;
};

test("公開 API がページモジュールの中身に入れる値と、同じ値を返すこと", async () => {
  await using server = await createTestClient();
  await prepareTestKinds(server, [home]);

  const { visible } = await createImages(server);
  const notes = await createNotes(server, { count: 2, coverImageId: visible });
  const { admin } = server.client;

  const { id } = await admin.pageModules.create({
    kind: "home",
    slug: "home",
    title: "ホーム",
    content: { cover: visible, notes },
  });

  await admin.pageModules.publish({ id });

  const { content } = await server
    .internal()
    .public.pageModules.get({ kind: "home", slug: "home" });

  const values = await admin.pageModules.publishedValues({
    imageIds: [visible.toUpperCase()],
    tagIds: [notes.toUpperCase()],
  });

  const collection = values.collections[notes];

  expect(content).toEqual({
    cover: values.images[visible] ?? null,
    notes: collection?.articles ?? null,
  });
  expect(collection?.total).toBe(2);
});

test("記事は新しい順の3件までにし、公開サイトに渡す件数を添えること", async () => {
  await using server = await createTestClient();
  await prepareTestKinds(server, [home]);

  const { hidden } = await createImages(server);
  const notes = await createNotes(server, { count: 5, coverImageId: hidden });

  const { collections } = await server.client.admin.pageModules.publishedValues(
    {
      imageIds: [],
      tagIds: [notes],
    },
  );

  expect(collections[notes]?.total).toBe(5);
  expect(collections[notes]?.articles).toMatchObject([
    { slug: "note-5", cover: { available: false } },
    { slug: "note-4" },
    { slug: "note-3" },
  ]);
});

test("非公開の画像、無い画像、固定していないタグも、公開サイトが受け取るとおりに返すこと", async () => {
  await using server = await createTestClient();
  await prepareTestKinds(server, [home]);

  const { hidden } = await createImages(server);
  const missing = crypto.randomUUID();
  const loose = await server.client.admin.tags.create({ name: "メモ" });

  expect(
    await server.client.admin.pageModules.publishedValues({
      imageIds: [hidden, missing],
      tagIds: [loose.id],
    }),
  ).toEqual({
    images: {
      [hidden]: { available: false },
      [missing]: { available: false },
    },
    collections: { [loose.id]: { articles: [], total: 0 } },
  });
});
