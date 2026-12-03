import { expect, test } from "bun:test";

import {
  TEST_NOW,
  catchErrorCode,
  createTestClient,
  insertImages,
  signInAsAdmin,
} from "@/test-client";

const MISSING_ID = "019b0000-0000-7000-8000-000000000000";

const makeClock = (initial = TEST_NOW) => {
  let current = initial;

  return {
    clock: { now: () => current },
    set: (next: Date) => {
      current = next;
    },
  };
};

const outcome = async (work: Promise<unknown>): Promise<string> => {
  try {
    await work;
    return "ok";
  } catch (error: unknown) {
    return error instanceof Error &&
      "code" in error &&
      typeof error.code === "string"
      ? error.code
      : "unknown";
  }
};

test("記事にタグを付け外しでき、updatedAt を変えず、存在しない対象を断ること", async () => {
  const { clock, set } = makeClock(new Date("2026-12-01T00:00:00.000Z"));
  await using server = await createTestClient({ clock });
  await signInAsAdmin(server);
  const { articles, tags } = server.client.admin;

  const created = await articles.create({
    slug: "tagged-article",
    title: "タグ付き記事",
    datetime: "2026-12-01T00:00:00.000Z",
    coverImageId: null,
    summary: null,
    body: "本文",
  });

  const note = await tags.create({ name: "手記" });

  set(new Date("2026-12-01T01:00:00.000Z"));
  await articles.addTag({ id: created.id, tagId: note.id });
  await articles.addTag({ id: created.id, tagId: note.id });

  const afterAdd = await articles.get({ id: created.id });

  expect(afterAdd.tags).toEqual([note]);
  expect(afterAdd.updatedAt).toBe(created.updatedAt);

  set(new Date("2026-12-01T02:00:00.000Z"));
  await articles.removeTag({ id: created.id, tagId: note.id });
  await articles.removeTag({ id: created.id, tagId: note.id });

  const afterRemove = await articles.get({ id: created.id });

  expect(afterRemove.tags).toEqual([]);
  expect(afterRemove.updatedAt).toBe(created.updatedAt);

  expect(
    await catchErrorCode(articles.addTag({ id: MISSING_ID, tagId: note.id })),
  ).toBe("NOT_FOUND");
  expect(
    await catchErrorCode(
      articles.addTag({ id: created.id, tagId: MISSING_ID }),
    ),
  ).toBe("NOT_FOUND");
  expect(
    await catchErrorCode(
      articles.removeTag({ id: MISSING_ID, tagId: note.id }),
    ),
  ).toBe("NOT_FOUND");
  expect(
    await catchErrorCode(
      articles.removeTag({ id: created.id, tagId: MISSING_ID }),
    ),
  ).toBe("NOT_FOUND");
});

test("記事のタグは固定タグを先に、普通のタグは記事での件数の多い順・同率 ID 昇順で並ぶこと", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);
  const { articles, images, tags } = server.client.admin;

  const pinnedFirst = await tags.create({ name: "固定1" });
  const pinnedSecond = await tags.create({ name: "固定2" });
  const popularInImages = await tags.create({ name: "画像で多い" });
  const popularInArticles = await tags.create({ name: "記事で多い" });
  const tieFirst = await tags.create({ name: "同率1" });
  const tieSecond = await tags.create({ name: "同率2" });

  await tags.pin({ id: pinnedSecond.id });
  await tags.pin({ id: pinnedFirst.id });

  const [img1 = "", img2 = "", img3 = ""] = await insertImages(server, [
    {},
    {},
    {},
  ]);

  await images.addTag({ id: img1, tagId: popularInImages.id });
  await images.addTag({ id: img2, tagId: popularInImages.id });
  await images.addTag({ id: img3, tagId: popularInImages.id });

  const first = await articles.create({
    slug: "article-1",
    title: "記事1",
    datetime: "2026-12-01T00:00:00.000Z",
    coverImageId: null,
    summary: null,
    body: "本文",
  });

  const second = await articles.create({
    slug: "article-2",
    title: "記事2",
    datetime: "2026-12-02T00:00:00.000Z",
    coverImageId: null,
    summary: null,
    body: "本文",
  });

  for (const tag of [
    pinnedFirst,
    pinnedSecond,
    popularInImages,
    popularInArticles,
    tieFirst,
    tieSecond,
  ]) {
    await articles.addTag({ id: first.id, tagId: tag.id });
  }

  await articles.addTag({ id: second.id, tagId: popularInArticles.id });

  const expectedOrder = [
    pinnedSecond,
    pinnedFirst,
    popularInArticles,
    popularInImages,
    tieFirst,
    tieSecond,
  ];

  expect((await articles.get({ id: first.id })).tags).toEqual(expectedOrder);

  const listedDraft = (await articles.drafts()).drafts.find(
    ({ id }) => id === first.id,
  );

  expect(listedDraft?.tags).toEqual(expectedOrder);

  const updated = await articles.update({
    id: first.id,
    slug: first.slug,
    title: "更新後",
    datetime: first.datetime,
    coverImageId: null,
    summary: null,
    body: first.body,
  });

  expect(updated.tags).toEqual(expectedOrder);

  const published = await articles.publish({ id: first.id });

  expect(published.tags).toEqual(expectedOrder);

  const listed = (await articles.list({})).articles.find(
    ({ id }) => id === first.id,
  );

  expect(listed?.tags).toEqual(expectedOrder);

  const unpublished = await articles.unpublish({ id: first.id });

  expect(unpublished.tags).toEqual(expectedOrder);
});

test("記事一覧をタグ条件と公開状態の組み合わせで絞り込めること", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);
  const { articles, tags } = server.client.admin;

  const alpha = await tags.create({ name: "α" });
  const beta = await tags.create({ name: "β" });

  const none = await articles.create({
    slug: "none",
    title: "タグ無し",
    datetime: "2026-12-01T00:00:00.000Z",
    coverImageId: null,
    summary: null,
    body: "",
  });

  const onlyAlpha = await articles.create({
    slug: "only-alpha",
    title: "αのみ",
    datetime: "2026-12-02T00:00:00.000Z",
    coverImageId: null,
    summary: null,
    body: "",
  });

  const both = await articles.create({
    slug: "both",
    title: "両方",
    datetime: "2026-12-03T00:00:00.000Z",
    coverImageId: null,
    summary: null,
    body: "",
  });

  await articles.addTag({ id: onlyAlpha.id, tagId: alpha.id });
  await articles.addTag({ id: both.id, tagId: alpha.id });
  await articles.addTag({ id: both.id, tagId: beta.id });
  await articles.unpublish({ id: none.id });
  await articles.unpublish({ id: onlyAlpha.id });
  await articles.publish({ id: both.id });

  expect(
    (await articles.list({ tags: [] })).articles.map(({ id }) => id),
  ).toEqual([both.id, onlyAlpha.id, none.id]);
  expect(
    (await articles.list({ tags: "untagged" })).articles.map(({ id }) => id),
  ).toEqual([none.id]);
  expect(
    (await articles.list({ tags: [alpha.id, beta.id] })).articles.map(
      ({ id }) => id,
    ),
  ).toEqual([both.id, onlyAlpha.id]);
  expect(
    (
      await articles.list({
        tags: [alpha.id.toUpperCase(), alpha.id, beta.id],
        match: "all",
      })
    ).articles.map(({ id }) => id),
  ).toEqual([both.id]);
  expect(
    (
      await articles.list({
        statuses: ["unpublished"],
        tags: [alpha.id],
      })
    ).articles.map(({ id }) => id),
  ).toEqual([onlyAlpha.id]);
});

test("記事に付いているタグは削除できず、外すか記事を削除すれば消せること", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);
  const { articles, tags } = server.client.admin;

  const tagA = await tags.create({ name: "タグA" });
  const tagB = await tags.create({ name: "タグB" });

  const created = await articles.create({
    slug: "guard-test",
    title: "削除ガード",
    datetime: "2026-12-01T00:00:00.000Z",
    coverImageId: null,
    summary: null,
    body: "",
  });

  await articles.addTag({ id: created.id, tagId: tagA.id });
  await articles.addTag({ id: created.id, tagId: tagB.id });

  expect(await catchErrorCode(tags.delete({ id: tagA.id }))).toBe("TAG_IN_USE");

  await articles.removeTag({ id: created.id, tagId: tagA.id });
  await tags.delete({ id: tagA.id });

  expect(await catchErrorCode(tags.delete({ id: tagB.id }))).toBe("TAG_IN_USE");

  await articles.delete({ id: created.id });
  await tags.delete({ id: tagB.id });
});

test("片方の記事からタグを外しても、ほかの記事に付いた同じタグは残ること", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);
  const { articles, tags } = server.client.admin;

  const shared = await tags.create({ name: "共通" });

  const first = await articles.create({
    slug: "first-shared",
    title: "記事1",
    datetime: "2026-12-01T00:00:00.000Z",
    coverImageId: null,
    summary: null,
    body: "",
  });

  const second = await articles.create({
    slug: "second-shared",
    title: "記事2",
    datetime: "2026-12-02T00:00:00.000Z",
    coverImageId: null,
    summary: null,
    body: "",
  });

  await articles.addTag({ id: first.id, tagId: shared.id });
  await articles.addTag({ id: second.id, tagId: shared.id });

  await articles.removeTag({ id: first.id, tagId: shared.id });

  expect((await articles.get({ id: first.id })).tags).toEqual([]);
  expect((await articles.get({ id: second.id })).tags).toEqual([shared]);
});

test("記事へのタグ付与とタグ削除が同時に起きても、結果が一貫すること", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);
  const { articles, tags } = server.client.admin;

  const created = await articles.create({
    slug: "race-test",
    title: "競合テスト",
    datetime: "2026-12-01T00:00:00.000Z",
    coverImageId: null,
    summary: null,
    body: "",
  });

  const target = await tags.create({ name: "競合タグ" });

  const [addResult, deleteResult] = await Promise.all([
    outcome(articles.addTag({ id: created.id, tagId: target.id })),
    outcome(tags.delete({ id: target.id })),
  ]);

  const currentTags = (await articles.get({ id: created.id })).tags;

  if (addResult === "ok") {
    expect(deleteResult).toBe("TAG_IN_USE");
    expect(currentTags).toEqual([target]);
  } else {
    expect(addResult).toBe("NOT_FOUND");
    expect(deleteResult).toBe("ok");
    expect(currentTags).toEqual([]);
  }
});
