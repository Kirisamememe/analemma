import { expect, test } from "bun:test";

import {
  TEST_NOW,
  catchErrorCode,
  createTestClient,
  signInAsAdmin,
} from "@/test-client";

const MISSING_ID = "019b0000-0000-7000-8000-000000000000";
const COVER_A = "019b0000-0000-7000-8000-000000000001";

test("記事を非公開で作成し、取得・slug 重複・不正入力を扱えること", async () => {
  await using server = await createTestClient();
  const api = server.client.admin.articles;

  expect(await catchErrorCode(api.list({}))).toBe("UNAUTHORIZED");
  await signInAsAdmin(server);

  const created = await api.create({
    slug: "first-note",
    title: " 最初の記事 ",
    date: "2026-12-01",
    coverImageId: null,
    summary: null,
    body: "",
  });

  expect(created).toEqual({
    id: created.id,
    slug: "first-note",
    title: "最初の記事",
    date: "2026-12-01",
    coverImageId: null,
    summary: null,
    body: "",
    published: false,
    publishedAt: null,
    createdAt: TEST_NOW.toISOString(),
    updatedAt: TEST_NOW.toISOString(),
  });

  expect(await api.get({ id: created.id })).toEqual(created);
  expect(await catchErrorCode(api.get({ id: MISSING_ID }))).toBe("NOT_FOUND");
  expect(
    await catchErrorCode(
      api.create({
        slug: "first-note",
        title: "別の記事",
        date: "2026-12-01",
        coverImageId: null,
        summary: null,
        body: "本文",
      }),
    ),
  ).toBe("SLUG_TAKEN");

  for (const invalid of [
    {
      slug: "Bad_Slug",
      title: "題",
      date: "2026-12-01",
      coverImageId: null,
      summary: null,
      body: "",
    },
    {
      slug: "valid",
      title: "   ",
      date: "2026-12-01",
      coverImageId: null,
      summary: null,
      body: "",
    },
    {
      slug: "valid",
      title: "改行\nあり",
      date: "2026-12-01",
      coverImageId: null,
      summary: null,
      body: "",
    },
    {
      slug: "valid",
      title: "題",
      date: "2026-13-01",
      coverImageId: null,
      summary: null,
      body: "",
    },
    {
      slug: "valid",
      title: "題",
      date: "0000-01-01",
      coverImageId: null,
      summary: null,
      body: "",
    },
    {
      slug: "valid",
      title: "題",
      date: "2026-12-01",
      coverImageId: "not-a-uuid",
      summary: null,
      body: "",
    },
    {
      slug: "valid",
      title: "題",
      date: "2026-12-01",
      coverImageId: null,
      summary: "   ",
      body: "",
    },
    {
      slug: "valid",
      title: "題",
      date: "2026-12-01",
      coverImageId: null,
      summary: "\u0000",
      body: "",
    },
    {
      slug: "valid",
      title: "題",
      date: "2026-12-01",
      coverImageId: null,
      summary: null,
      body: "\u0000",
    },
  ]) {
    expect(await catchErrorCode(api.create(invalid))).toBe("BAD_REQUEST");
  }
});

test("一覧は本文を含まず、日付の新しい順と同日内の ID 降順で並び、公開状態で絞れること", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);
  const api = server.client.admin.articles;

  const oldArticle = await api.create({
    slug: "old",
    title: "古い記事",
    date: "2026-11-01",
    coverImageId: COVER_A,
    summary: " 古い概要 ",
    body: "古い本文",
  });

  expect(oldArticle.coverImageId).toBe(COVER_A);
  expect(oldArticle.summary).toBe("古い概要");
  expect(await api.get({ id: oldArticle.id })).toEqual(oldArticle);

  const sameDayFirst = await api.create({
    slug: "same-1",
    title: "同日1",
    date: "2026-12-01",
    coverImageId: COVER_A,
    summary: null,
    body: "本文1",
  });

  const sameDaySecond = await api.create({
    slug: "same-2",
    title: "同日2",
    date: "2026-12-01",
    coverImageId: null,
    summary: null,
    body: "本文2",
  });

  const all = await api.list({});

  const sameDayExpected = [sameDayFirst.id, sameDaySecond.id]
    .toSorted()
    .toReversed();

  expect(all.articles.map(({ id }) => id)).toEqual([
    ...sameDayExpected,
    oldArticle.id,
  ]);
  expect(all.articles.at(-1)).toMatchObject({
    id: oldArticle.id,
    coverImageId: COVER_A,
    summary: "古い概要",
  });
  expect("body" in (all.articles[0] ?? {})).toBe(false);
  expect((await api.list({ published: true })).articles).toEqual([]);
  expect(
    (await api.list({ published: false })).articles.map(({ id }) => id),
  ).toEqual([...sameDayExpected, oldArticle.id]);
});
