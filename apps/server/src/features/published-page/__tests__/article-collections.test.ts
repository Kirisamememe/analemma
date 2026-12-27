import { expect, test } from "bun:test";

import type {
  KindDefinitionInput,
  PageModuleContent,
} from "@analemma/contract";

import { image } from "@/db/schema/image";
import { openDatabase } from "@/platform/database";
import { toTestDatabaseTarget } from "@/platform/test-database/to-test-database-target";
import {
  type TestClient,
  createTestClient,
  prepareTestKinds,
  TEST_NOW,
} from "@/test-client";

const notes = {
  type: "articleCollection",
  key: "notes",
  label: "手記",
} as const;

const home: KindDefinitionInput = {
  name: "home",
  label: "ホーム",
  fields: [
    notes,
    {
      type: "repeat",
      key: "sections",
      label: "欄",
      optional: true,
      fields: [notes],
    },
  ],
};

const page = { kind: "home", slug: "home", title: "ホーム" };

/** テストで作る記事の値。 */
type ArticleInput = {
  /** slug。 */
  readonly slug: string;
  /** 記事の日時。 */
  readonly datetime: string;
  /** 付けるタグの ID。 */
  readonly tagIds: readonly string[];
  /** カバーの画像の ID。 */
  readonly coverImageId?: string;
  /** 公開するか。 */
  readonly published?: boolean;
};

const createArticle = async (
  { client: { admin } }: TestClient,
  { slug, datetime, tagIds, coverImageId, published = true }: ArticleInput,
): Promise<void> => {
  const { id } = await admin.articles.create({
    slug,
    title: slug,
    datetime,
    coverImageId: coverImageId ?? null,
    summary: null,
    body: "本文",
  });

  for (const tagId of tagIds) await admin.articles.addTag({ id, tagId });

  if (published) await admin.articles.publish({ id });
};

const createPinnedTag = async (
  { client: { admin } }: TestClient,
  name: string,
): Promise<string> => {
  const { id } = await admin.tags.create({ name });
  await admin.tags.pin({ id });

  return id;
};

const publishPage = async (
  { client: { admin } }: TestClient,
  content: PageModuleContent,
): Promise<void> => {
  const { id } = await admin.pageModules.create({ ...page, content });

  await admin.pageModules.publish({ id });
};

const readContent = async (server: TestClient) =>
  (
    await server
      .internal()
      .public.pageModules.get({ kind: page.kind, slug: page.slug })
  ).content;

test("固定タグが付いた公開している記事の概要だけを、日時の新しい順に返すこと", async () => {
  await using server = await createTestClient();
  await prepareTestKinds(server, [home]);

  const note = await createPinnedTag(server, "手記");
  const travel = await createPinnedTag(server, "旅");

  await createArticle(server, {
    slug: "old",
    datetime: "2026-01-01T00:00:00.000Z",
    tagIds: [note, travel],
  });
  await createArticle(server, {
    slug: "new",
    datetime: "2026-03-01T00:00:00.000Z",
    tagIds: [note],
  });
  await createArticle(server, {
    slug: "draft",
    datetime: "2026-04-01T00:00:00.000Z",
    tagIds: [note],
    published: false,
  });
  await createArticle(server, {
    slug: "untagged",
    datetime: "2026-05-01T00:00:00.000Z",
    tagIds: [],
  });
  await publishPage(server, {
    notes: note.toUpperCase(),
    sections: [{ notes: travel }],
  });

  const old = {
    slug: "old",
    title: "old",
    datetime: "2026-01-01T00:00:00.000Z",
    cover: null,
    summary: null,
    listedIn: [{ kind: "home", slug: "home" }],
  };

  expect(await readContent(server)).toEqual({
    notes: [
      {
        ...old,
        slug: "new",
        title: "new",
        datetime: "2026-03-01T00:00:00.000Z",
      },
      old,
    ],
    sections: [{ notes: [old] }],
  });
});

test("記事のカバーは、公開していれば画像を、非公開なら取得できないことを返すこと", async () => {
  await using server = await createTestClient();
  await prepareTestKinds(server, [home]);
  const visible = crypto.randomUUID();
  const hidden = crypto.randomUUID();

  await using connection = openDatabase({
    target: toTestDatabaseTarget(server.databaseName),
    logger: { write: () => undefined },
  });

  const dates = { createdAt: TEST_NOW, updatedAt: TEST_NOW };
  await connection.db.insert(image).values([
    { id: visible, ...dates, status: "published", publishedAt: TEST_NOW },
    { id: hidden, ...dates, status: "unpublished" },
  ]);

  const note = await createPinnedTag(server, "手記");

  await createArticle(server, {
    slug: "visible",
    datetime: "2026-02-01T00:00:00.000Z",
    tagIds: [note],
    coverImageId: visible,
  });
  await createArticle(server, {
    slug: "hidden",
    datetime: "2026-01-01T00:00:00.000Z",
    tagIds: [note],
    coverImageId: hidden,
  });
  await publishPage(server, { notes: note });

  expect(await readContent(server)).toMatchObject({
    notes: [
      {
        slug: "visible",
        cover: {
          available: true,
          image: await server.internal().public.images.get({ id: visible }),
        },
      },
      { slug: "hidden", cover: { available: false } },
    ],
  });
});

test("固定していないタグと無いタグでも保存でき、公開 API では空の一覧を返すこと", async () => {
  await using server = await createTestClient();
  await prepareTestKinds(server, [home]);

  const { id: ordinary } = await server.client.admin.tags.create({
    name: "散歩",
  });

  await createArticle(server, {
    slug: "walk",
    datetime: "2026-01-01T00:00:00.000Z",
    tagIds: [ordinary],
  });
  await publishPage(server, {
    notes: ordinary,
    sections: [{ notes: crypto.randomUUID() }],
  });

  expect(await readContent(server)).toEqual({
    notes: [],
    sections: [{ notes: [] }],
  });
});
