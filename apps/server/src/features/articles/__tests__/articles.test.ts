import { expect, test } from "bun:test";

import type { ContractInputs } from "@analemma/contract";

import {
  TEST_NOW,
  catchErrorCode,
  createTestClient,
  signInAsAdmin,
} from "@/test-client";

const MISSING_ID = "019b0000-0000-7000-8000-000000000000";
const COVER_A = "019b0000-0000-7000-8000-000000000001";
const COVER_B = "019b0000-0000-7000-8000-000000000002";

const makeClock = (initial = TEST_NOW) => {
  let current = initial;

  return {
    clock: { now: () => current },
    set: (next: Date) => {
      current = next;
    },
  };
};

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
    tags: [],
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

  await api.publish({ id: oldArticle.id });
  await api.publish({ id: sameDaySecond.id });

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

  expect(
    (await api.list({ published: true })).articles.map(({ id }) => id),
  ).toEqual([sameDaySecond.id, oldArticle.id]);
  expect(
    (await api.list({ published: false })).articles.map(({ id }) => id),
  ).toEqual([sameDayFirst.id]);
});

test("書き換えは内容が変わったときだけ updatedAt を進め、null と値の切り替えも反映すること", async () => {
  const { clock, set } = makeClock(new Date("2026-12-01T00:00:00.000Z"));
  await using server = await createTestClient({ clock });
  await signInAsAdmin(server);
  const api = server.client.admin.articles;

  const first = await api.create({
    slug: "first",
    title: "最初の題",
    date: "2026-12-01",
    coverImageId: null,
    summary: null,
    body: "本文",
  });

  const second = await api.create({
    slug: "second",
    title: "次の題",
    date: "2026-12-02",
    coverImageId: null,
    summary: null,
    body: "本文",
  });

  set(new Date("2026-12-01T01:00:00.000Z"));

  const unchanged = await api.update({
    id: first.id,
    slug: "first",
    title: "最初の題",
    date: "2026-12-01",
    coverImageId: null,
    summary: null,
    body: "本文",
  });

  expect(unchanged.updatedAt).toBe(first.updatedAt);

  set(new Date("2026-12-01T02:00:00.000Z"));

  const withCover = await api.update({
    id: first.id,
    slug: "first",
    title: "最初の題",
    date: "2026-12-01",
    coverImageId: COVER_A,
    summary: "概要を足す",
    body: "本文",
  });

  expect(withCover.coverImageId).toBe(COVER_A);
  expect(withCover.summary).toBe("概要を足す");
  expect(withCover.updatedAt).toBe("2026-12-01T02:00:00.000Z");

  set(new Date("2026-12-01T03:00:00.000Z"));

  const unchangedWithValues = await api.update({
    id: first.id,
    slug: "first",
    title: "最初の題",
    date: "2026-12-01",
    coverImageId: COVER_A,
    summary: "概要を足す",
    body: "本文",
  });

  expect(unchangedWithValues.updatedAt).toBe("2026-12-01T02:00:00.000Z");

  set(new Date("2026-12-01T04:00:00.000Z"));

  const cleared = await api.update({
    id: first.id,
    slug: "first-renamed",
    title: "新しい題",
    date: "2026-12-03",
    coverImageId: COVER_B,
    summary: null,
    body: "# 見出し",
  });

  expect(cleared).toMatchObject({
    slug: "first-renamed",
    title: "新しい題",
    date: "2026-12-03",
    coverImageId: COVER_B,
    summary: null,
    body: "# 見出し",
    updatedAt: "2026-12-01T04:00:00.000Z",
  });

  set(new Date("2026-12-01T05:00:00.000Z"));

  const coverCleared = await api.update({
    id: first.id,
    slug: "first-renamed",
    title: "新しい題",
    date: "2026-12-03",
    coverImageId: null,
    summary: null,
    body: "# 見出し",
  });

  expect(coverCleared.coverImageId).toBeNull();
  expect(coverCleared.updatedAt).toBe("2026-12-01T05:00:00.000Z");

  const latest: ContractInputs["admin"]["articles"]["update"] = {
    id: first.id,
    slug: "first-renamed",
    title: "新しい題",
    date: "2026-12-03",
    coverImageId: null,
    summary: null,
    body: "# 見出し",
  };

  for (const [hour, patch] of [
    ["06", { slug: "first-slug-only" }],
    ["07", { title: "題だけ変更" }],
    ["08", { date: "2026-12-04" }],
    ["09", { coverImageId: COVER_A }],
    ["10", { summary: "概要だけ変更" }],
    ["11", { body: "本文だけ変更" }],
  ] as const) {
    const expectedAt = `2026-12-01T${hour}:00:00.000Z`;
    set(new Date(expectedAt));
    Object.assign(latest, patch);
    const updated = await api.update(latest);

    expect(updated.updatedAt).toBe(expectedAt);
  }

  expect(
    await catchErrorCode(
      api.update({
        id: first.id,
        slug: second.slug,
        title: "新しい題",
        date: "2026-12-03",
        coverImageId: null,
        summary: null,
        body: "# 見出し",
      }),
    ),
  ).toBe("SLUG_TAKEN");

  expect(
    await catchErrorCode(
      api.update({
        id: MISSING_ID,
        slug: "missing",
        title: "無い記事",
        date: "2026-12-03",
        coverImageId: null,
        summary: null,
        body: "",
      }),
    ),
  ).toBe("NOT_FOUND");
});

test("公開と非公開で updatedAt を変えず、物理削除で一覧と取得から消えること", async () => {
  const { clock, set } = makeClock(new Date("2026-12-01T00:00:00.000Z"));
  await using server = await createTestClient({ clock });
  await signInAsAdmin(server);
  const api = server.client.admin.articles;

  const created = await api.create({
    slug: "publish-target",
    title: "公開する記事",
    date: "2026-12-01",
    coverImageId: null,
    summary: null,
    body: "本文",
  });

  set(new Date("2026-12-01T01:00:00.000Z"));
  const published = await api.publish({ id: created.id });
  expect(published.published).toBe(true);
  expect(published.publishedAt).toBe("2026-12-01T01:00:00.000Z");
  expect(published.updatedAt).toBe(created.updatedAt);

  set(new Date("2026-12-01T02:00:00.000Z"));
  const republished = await api.publish({ id: created.id });
  expect(republished.publishedAt).toBe("2026-12-01T01:00:00.000Z");
  expect(republished.updatedAt).toBe(created.updatedAt);

  set(new Date("2026-12-01T03:00:00.000Z"));
  const unpublished = await api.unpublish({ id: created.id });
  expect(unpublished.published).toBe(false);
  expect(unpublished.publishedAt).toBeNull();
  expect(unpublished.updatedAt).toBe(created.updatedAt);

  expect(await catchErrorCode(api.publish({ id: MISSING_ID }))).toBe(
    "NOT_FOUND",
  );
  expect(await catchErrorCode(api.unpublish({ id: MISSING_ID }))).toBe(
    "NOT_FOUND",
  );

  await api.delete({ id: created.id });
  expect(await catchErrorCode(api.get({ id: created.id }))).toBe("NOT_FOUND");
  expect((await api.list({})).articles).toEqual([]);
  expect(await catchErrorCode(api.delete({ id: created.id }))).toBe(
    "NOT_FOUND",
  );
});
