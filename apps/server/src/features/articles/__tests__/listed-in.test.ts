import { expect, test } from "bun:test";

import type {
  KindDefinitionInput,
  PageModuleContent,
} from "@analemma/contract";

import {
  type TestClient,
  createTestClient,
  prepareTestKinds,
} from "@/test-client";

const collection = { type: "articleCollection", label: "一覧" } as const;

const list: KindDefinitionInput = {
  name: "list",
  label: "記事一覧",
  fields: [{ ...collection, key: "articles" }],
};

const home: KindDefinitionInput = {
  name: "home",
  label: "ホーム",
  fields: [
    { ...collection, key: "recent", optional: true },
    {
      type: "repeat",
      key: "sections",
      label: "欄",
      optional: true,
      fields: [{ ...collection, key: "articles" }],
    },
  ],
};

const createPinnedTag = async (
  { client: { admin } }: TestClient,
  name: string,
): Promise<string> => {
  const { id } = await admin.tags.create({ name });
  await admin.tags.pin({ id });

  return id;
};

/** テストで公開する記事の値。 */
type ArticleInput = {
  /** slug。 */
  readonly slug: string;
  /** 付けるタグの ID。 */
  readonly tagIds: readonly string[];
};

/** テストで作るページモジュールの値。 */
type PageInput = {
  /** 種類の名前。 */
  readonly kind: string;
  /** slug。 */
  readonly slug: string;
  /** 中身。 */
  readonly content: PageModuleContent;
};

const publishArticle = async (
  { client: { admin } }: TestClient,
  { slug, tagIds }: ArticleInput,
): Promise<void> => {
  const { id } = await admin.articles.create({
    slug,
    title: slug,
    datetime: "2026-01-01T00:00:00.000Z",
    coverImageId: null,
    summary: null,
    body: "本文",
  });

  for (const tagId of tagIds) await admin.articles.addTag({ id, tagId });

  await admin.articles.publish({ id });
};

const createPage = async (
  { client: { admin } }: TestClient,
  input: PageInput,
): Promise<string> =>
  (await admin.pageModules.create({ ...input, title: input.slug })).id;

const readListedIn = async (server: TestClient, slug: string) =>
  (await server.internal().public.articles.get({ slug })).listedIn;

test("記事の固定タグを条件に使う公開しているページモジュールを、作った順に1回ずつ返すこと", async () => {
  await using server = await createTestClient();
  await prepareTestKinds(server, [list, home]);
  const { admin } = server.client;

  const note = await createPinnedTag(server, "手記");
  const travel = await createPinnedTag(server, "旅");
  await publishArticle(server, { slug: "both", tagIds: [note, travel] });
  await publishArticle(server, { slug: "travel-only", tagIds: [travel] });

  const first = await createPage(server, {
    kind: "home",
    slug: "home",
    content: { recent: note, sections: [{ articles: note.toUpperCase() }] },
  });

  const second = await createPage(server, {
    kind: "list",
    slug: "notes",
    content: { articles: travel },
  });

  await createPage(server, {
    kind: "list",
    slug: "hidden",
    content: { articles: note },
  });
  await admin.pageModules.publish({ id: second });
  await admin.pageModules.publish({ id: first });

  expect(await readListedIn(server, "both")).toEqual([
    { kind: "home", slug: "home" },
    { kind: "list", slug: "notes" },
  ]);
  expect(await readListedIn(server, "travel-only")).toEqual([
    { kind: "list", slug: "notes" },
  ]);

  const { tags } = await admin.tags.list({ scope: "articles" });
  await admin.tags.reorderPinned({
    tagIds: tags.map(({ id }) => id).toReversed(),
  });
  expect(await readListedIn(server, "both")).toEqual([
    { kind: "home", slug: "home" },
    { kind: "list", slug: "notes" },
  ]);

  await admin.pageModules.unpublish({ id: first });
  expect(await readListedIn(server, "both")).toEqual([
    { kind: "list", slug: "notes" },
  ]);
});

test("固定していないタグだけで選ばれている記事と、定義から消えたフィールドの条件は、数えないこと", async () => {
  await using server = await createTestClient();
  const token = await prepareTestKinds(server, [list, home]);
  const { admin } = server.client;

  const { id: ordinary } = await admin.tags.create({ name: "散歩" });
  const note = await createPinnedTag(server, "手記");
  await publishArticle(server, { slug: "walk", tagIds: [ordinary, note] });

  const ordinaryPage = await createPage(server, {
    kind: "list",
    slug: "walks",
    content: { articles: ordinary },
  });

  const homePage = await createPage(server, {
    kind: "home",
    slug: "home",
    content: { recent: note },
  });

  await admin.pageModules.publish({ id: ordinaryPage });
  await admin.pageModules.publish({ id: homePage });
  expect(await readListedIn(server, "walk")).toEqual([
    { kind: "home", slug: "home" },
  ]);

  await server.internal(token).deploy.kinds.push({
    kinds: [{ ...home, fields: home.fields.slice(1) }],
  });
  expect(await readListedIn(server, "walk")).toEqual([]);
});
