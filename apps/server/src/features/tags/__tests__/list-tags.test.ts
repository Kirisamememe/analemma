import { expect, test } from "bun:test";

import type { KindDefinitionInput } from "@analemma/contract";

import {
  catchErrorCode,
  createTestClient,
  insertImages,
  prepareTestKinds,
  SUCCEEDED,
  type TestClient,
} from "@/test-client";

const list: KindDefinitionInput = {
  name: "list",
  label: "一覧",
  fields: [{ type: "articleCollection", key: "articles", label: "記事" }],
};

/** 画像だけ・記事だけ・両方・ページモジュールで使うタグと、使っていないタグを用意する。 */
const seedTags = async (server: TestClient) => {
  await prepareTestKinds(server, [list]);
  const { articles, images, pageModules, tags } = server.client.admin;
  const unused = await tags.create({ name: "未使用" });
  const photo = await tags.create({ name: "写真" });
  const diary = await tags.create({ name: "手記" });
  const both = await tags.create({ name: "両方" });
  const front = await tags.create({ name: "トップ" });
  await tags.pin({ id: front.id });

  const [first = "", hidden = ""] = await insertImages(server, [
    {},
    { status: "unpublished", publishedAt: null },
  ]);

  for (const id of [first, hidden]) {
    await images.addTag({ id, tagId: photo.id });
  }

  await images.addTag({ id: first, tagId: both.id });

  for (const tagIds of [[diary.id, both.id], [diary.id], [both.id]]) {
    const { id } = await articles.create({
      slug: null,
      title: null,
      datetime: null,
      coverImageId: null,
      summary: null,
      body: "",
    });

    for (const tagId of tagIds) await articles.addTag({ id, tagId });
  }

  await pageModules.create({
    kind: "list",
    slug: "notes",
    title: "手記の一覧",
    content: { articles: front.id },
  });

  return { unused, photo, diary, both, front };
};

test("素材を選ぶと、すべてのタグを固定タグを先に、その素材に付けた件数の多い順、同じ件数なら作った順に並べ、件数は返さないこと", async () => {
  await using server = await createTestClient();
  const { unused, photo, diary, both, front } = await seedTags(server);
  const { tags } = server.client.admin;
  const pinned = { ...front, pinned: true };

  const regular = (items: readonly (typeof photo)[]) =>
    items.map((tag) => ({ ...tag, pinned: false }));

  expect(await tags.list({ scope: "images" })).toEqual({
    scope: "images",
    tags: [pinned, ...regular([photo, both, unused, diary])],
  });
  expect(await tags.list({ scope: "articles" })).toEqual({
    scope: "articles",
    tags: [pinned, ...regular([diary, both, unused, photo])],
  });
});

test("すべてを数えると、下書きや非公開も含む使用件数の内訳を返し、普通のタグを素材に付けた件数の合計の多い順に並べること", async () => {
  await using server = await createTestClient();
  const { unused, photo, diary, both, front } = await seedTags(server);
  const { tags } = server.client.admin;

  expect(await tags.list({ scope: "all" })).toEqual({
    scope: "all",
    tags: [
      {
        ...front,
        pinned: true,
        usage: { images: 0, articles: 0, pageModules: 1 },
      },
      {
        ...both,
        pinned: false,
        usage: { images: 1, articles: 2, pageModules: 0 },
      },
      {
        ...photo,
        pinned: false,
        usage: { images: 2, articles: 0, pageModules: 0 },
      },
      {
        ...diary,
        pinned: false,
        usage: { images: 0, articles: 2, pageModules: 0 },
      },
      {
        ...unused,
        pinned: false,
        usage: { images: 0, articles: 0, pageModules: 0 },
      },
    ],
  });
});

test("使用件数がすべて0件のタグだけを削除できること", async () => {
  await using server = await createTestClient();
  await seedTags(server);
  const { tags } = server.client.admin;
  const { tags: listed } = await tags.list({ scope: "all" });

  const outcomes = await Promise.all(
    listed.map(async ({ id, name }) => [
      name,
      await catchErrorCode(tags.delete({ id })),
    ]),
  );

  expect(Object.fromEntries(outcomes)).toEqual({
    トップ: "TAG_IN_USE",
    両方: "TAG_IN_USE",
    写真: "TAG_IN_USE",
    手記: "TAG_IN_USE",
    未使用: SUCCEEDED,
  });
});
