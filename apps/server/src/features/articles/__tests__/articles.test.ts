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

const articleInput = (
  patch: Partial<ContractInputs["admin"]["articles"]["create"]> = {},
): ContractInputs["admin"]["articles"]["create"] => ({
  slug: "valid",
  title: "題",
  datetime: "2026-12-01T00:00:00.000Z",
  coverImageId: null,
  summary: null,
  body: "",
  ...patch,
});

test("記事を下書きで作成し、取得・slug 重複・不正入力を扱えること", async () => {
  await using server = await createTestClient();
  const api = server.client.admin.articles;

  expect(await catchErrorCode(api.list({}))).toBe("UNAUTHORIZED");
  await signInAsAdmin(server);

  const created = await api.create(
    articleInput({
      slug: "first-note",
      title: " 最初の記事 ",
      datetime: "2026-12-01T09:00:00+09:00",
    }),
  );

  expect(created).toEqual({
    id: created.id,
    slug: "first-note",
    title: "最初の記事",
    datetime: "2026-12-01T00:00:00.000Z",
    coverImageId: null,
    summary: null,
    tags: [],
    body: "",
    status: "draft",
    publishedAt: null,
    createdAt: TEST_NOW.toISOString(),
    updatedAt: TEST_NOW.toISOString(),
  });

  expect(await api.get({ id: created.id })).toEqual(created);
  expect(await catchErrorCode(api.get({ id: MISSING_ID }))).toBe("NOT_FOUND");
  expect(
    await catchErrorCode(
      api.create(
        articleInput({ slug: "first-note", title: "別の記事", body: "本文" }),
      ),
    ),
  ).toBe("SLUG_TAKEN");

  for (const invalid of [
    articleInput({ slug: "Bad_Slug" }),
    articleInput({ title: "   " }),
    articleInput({ title: "改行\nあり" }),
    articleInput({ datetime: "2026-13-01T00:00:00Z" }),
    articleInput({ datetime: "2026-12-01" }),
    articleInput({ datetime: "2026-12-01T00:00:00" }),
    articleInput({ datetime: "0000-01-01T00:00:00Z" }),
    articleInput({ datetime: "0001-01-01T00:00:00+09:00" }),
    articleInput({ coverImageId: "not-a-uuid" }),
    articleInput({ summary: "   " }),
    articleInput({ summary: "\u0000" }),
    articleInput({ body: "\u0000" }),
  ]) {
    expect(await catchErrorCode(api.create(invalid))).toBe("BAD_REQUEST");
  }
});

test("一覧は下書きと本文を含まず、日時の新しい順と同時刻内の ID 降順で並び、公開状態で絞れること", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);
  const api = server.client.admin.articles;

  const oldArticle = await api.create(
    articleInput({
      slug: "old",
      title: "古い記事",
      datetime: "2026-11-01T10:00:00.000Z",
      coverImageId: COVER_A,
      summary: " 古い概要 ",
      body: "古い本文",
    }),
  );

  expect(oldArticle.coverImageId).toBe(COVER_A);
  expect(oldArticle.summary).toBe("古い概要");
  expect(await api.get({ id: oldArticle.id })).toEqual(oldArticle);

  const sameTimeFirst = await api.create(
    articleInput({
      slug: "same-1",
      title: "同時刻1",
      datetime: "2026-12-01T12:00:00.000Z",
      coverImageId: COVER_A,
      body: "本文1",
    }),
  );

  const sameTimeSecond = await api.create(
    articleInput({
      slug: "same-2",
      title: "同時刻2",
      datetime: "2026-12-01T12:00:00.000Z",
      body: "本文2",
    }),
  );

  const hidden = await api.create(
    articleInput({
      slug: "hidden",
      title: "非公開の記事",
      datetime: "2026-11-15T12:00:00.000Z",
      body: "本文3",
    }),
  );

  const draft = await api.create(
    articleInput({
      slug: "draft",
      title: "下書きの記事",
      datetime: "2026-12-02T12:00:00.000Z",
      body: "下書き本文",
    }),
  );

  await api.publish({ id: oldArticle.id });
  await api.publish({ id: sameTimeFirst.id });
  await api.publish({ id: sameTimeSecond.id });
  await api.publish({ id: hidden.id });
  await api.unpublish({ id: hidden.id });

  const all = await api.list({});

  const sameTimeExpected = [sameTimeFirst.id, sameTimeSecond.id]
    .toSorted()
    .toReversed();

  expect(all.articles.map(({ id }) => id)).toEqual([
    ...sameTimeExpected,
    hidden.id,
    oldArticle.id,
  ]);
  expect(all.articles.some(({ id }) => id === draft.id)).toBe(false);
  expect(all.articles.at(-1)).toMatchObject({
    id: oldArticle.id,
    coverImageId: COVER_A,
    cover: null,
    summary: "古い概要",
  });
  expect("body" in (all.articles[0] ?? {})).toBe(false);

  expect(
    (await api.list({ statuses: ["published"] })).articles.map(({ id }) => id),
  ).toEqual([...sameTimeExpected, oldArticle.id]);
  expect(
    (await api.list({ statuses: ["unpublished"] })).articles.map(
      ({ id }) => id,
    ),
  ).toEqual([hidden.id]);
});

test("書き換えは内容が変わったときだけ updatedAt を進め、null と値の切り替えも反映すること", async () => {
  const { clock, set } = makeClock(new Date("2026-12-01T00:00:00.000Z"));
  await using server = await createTestClient({ clock });
  await signInAsAdmin(server);
  const api = server.client.admin.articles;

  const first = await api.create(
    articleInput({ slug: "first", title: "最初の題", body: "本文" }),
  );

  const second = await api.create(
    articleInput({
      slug: "second",
      title: "次の題",
      datetime: "2026-12-02T00:00:00.000Z",
      body: "本文",
    }),
  );

  set(new Date("2026-12-01T01:00:00.000Z"));

  const unchanged = await api.update({
    id: first.id,
    ...articleInput({
      slug: "first",
      title: "最初の題",
      datetime: "2026-12-01T09:00:00+09:00",
      body: "本文",
    }),
  });

  expect(unchanged.updatedAt).toBe(first.updatedAt);

  set(new Date("2026-12-01T02:00:00.000Z"));

  const withCover = await api.update({
    id: first.id,
    ...articleInput({
      slug: "first",
      title: "最初の題",
      coverImageId: COVER_A,
      summary: "概要を足す",
      body: "本文",
    }),
  });

  expect(withCover.coverImageId).toBe(COVER_A);
  expect(withCover.summary).toBe("概要を足す");
  expect(withCover.updatedAt).toBe("2026-12-01T02:00:00.000Z");

  set(new Date("2026-12-01T03:00:00.000Z"));

  const unchangedWithValues = await api.update({
    id: first.id,
    ...articleInput({
      slug: "first",
      title: "最初の題",
      coverImageId: COVER_A,
      summary: "概要を足す",
      body: "本文",
    }),
  });

  expect(unchangedWithValues.updatedAt).toBe("2026-12-01T02:00:00.000Z");

  set(new Date("2026-12-01T04:00:00.000Z"));

  const cleared = await api.update({
    id: first.id,
    ...articleInput({
      slug: "first-renamed",
      title: "新しい題",
      datetime: "2026-12-03T00:00:00.000Z",
      coverImageId: COVER_B,
      body: "# 見出し",
    }),
  });

  expect(cleared).toMatchObject({
    slug: "first-renamed",
    title: "新しい題",
    datetime: "2026-12-03T00:00:00.000Z",
    coverImageId: COVER_B,
    summary: null,
    body: "# 見出し",
    updatedAt: "2026-12-01T04:00:00.000Z",
  });

  set(new Date("2026-12-01T05:00:00.000Z"));

  const coverCleared = await api.update({
    id: first.id,
    ...articleInput({
      slug: "first-renamed",
      title: "新しい題",
      datetime: "2026-12-03T00:00:00.000Z",
      body: "# 見出し",
    }),
  });

  expect(coverCleared.coverImageId).toBeNull();
  expect(coverCleared.updatedAt).toBe("2026-12-01T05:00:00.000Z");

  const latest: ContractInputs["admin"]["articles"]["update"] = {
    id: first.id,
    ...articleInput({
      slug: "first-renamed",
      title: "新しい題",
      datetime: "2026-12-03T00:00:00.000Z",
      body: "# 見出し",
    }),
  };

  for (const [hour, patch] of [
    ["06", { slug: "first-slug-only" }],
    ["07", { title: "題だけ変更" }],
    ["08", { datetime: "2026-12-04T00:00:00.000Z" }],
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
        ...articleInput({
          slug: second.slug,
          title: "新しい題",
          datetime: "2026-12-03T00:00:00.000Z",
          body: "# 見出し",
        }),
      }),
    ),
  ).toBe("SLUG_TAKEN");

  expect(
    await catchErrorCode(
      api.update({
        id: MISSING_ID,
        ...articleInput({
          slug: "missing",
          title: "無い記事",
          datetime: "2026-12-03T00:00:00.000Z",
        }),
      }),
    ),
  ).toBe("NOT_FOUND");
});

test("公開と非公開で updatedAt を変えず、最後に公開した日時を保ち、物理削除で消えること", async () => {
  const { clock, set } = makeClock(new Date("2026-12-01T00:00:00.000Z"));
  await using server = await createTestClient({ clock });
  await signInAsAdmin(server);
  const api = server.client.admin.articles;

  const created = await api.create(
    articleInput({
      slug: "publish-target",
      title: "公開する記事",
      body: "本文",
    }),
  );

  const draftToUnpublished = await api.create(
    articleInput({
      slug: "draft-unpublish",
      title: "下書きから非公開",
      body: "本文",
    }),
  );

  set(new Date("2026-12-01T01:00:00.000Z"));
  const published = await api.publish({ id: created.id });
  expect(published.status).toBe("published");
  expect(published.publishedAt).toBe("2026-12-01T01:00:00.000Z");
  expect(published.updatedAt).toBe(created.updatedAt);

  set(new Date("2026-12-01T02:00:00.000Z"));
  const republishedSame = await api.publish({ id: created.id });
  expect(republishedSame.status).toBe("published");
  expect(republishedSame.publishedAt).toBe("2026-12-01T01:00:00.000Z");
  expect(republishedSame.updatedAt).toBe(created.updatedAt);

  set(new Date("2026-12-01T03:00:00.000Z"));
  const unpublished = await api.unpublish({ id: created.id });
  expect(unpublished.status).toBe("unpublished");
  expect(unpublished.publishedAt).toBe("2026-12-01T01:00:00.000Z");
  expect(unpublished.updatedAt).toBe(created.updatedAt);

  set(new Date("2026-12-01T04:00:00.000Z"));
  const publishedAgain = await api.publish({ id: created.id });
  expect(publishedAgain.status).toBe("published");
  expect(publishedAgain.publishedAt).toBe("2026-12-01T04:00:00.000Z");
  expect(publishedAgain.updatedAt).toBe(created.updatedAt);

  set(new Date("2026-12-01T05:00:00.000Z"));
  const unpublishedDraft = await api.unpublish({ id: draftToUnpublished.id });
  expect(unpublishedDraft.status).toBe("unpublished");
  expect(unpublishedDraft.publishedAt).toBeNull();
  expect(unpublishedDraft.updatedAt).toBe(draftToUnpublished.updatedAt);

  expect(await catchErrorCode(api.publish({ id: MISSING_ID }))).toBe(
    "NOT_FOUND",
  );
  expect(await catchErrorCode(api.unpublish({ id: MISSING_ID }))).toBe(
    "NOT_FOUND",
  );

  await api.delete({ id: created.id });
  await api.delete({ id: draftToUnpublished.id });
  expect(await catchErrorCode(api.get({ id: created.id }))).toBe("NOT_FOUND");
  expect((await api.list({})).articles).toEqual([]);
  expect(await catchErrorCode(api.delete({ id: created.id }))).toBe(
    "NOT_FOUND",
  );
});
