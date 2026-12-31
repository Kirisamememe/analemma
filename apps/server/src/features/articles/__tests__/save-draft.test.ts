import { expect, test } from "bun:test";

import type { ContractInputs } from "@analemma/contract";

import {
  catchErrorCode,
  createTestClient,
  insertImages,
  signInAsAdmin,
} from "@/test-client";

const MISSING_ID = "019b0000-0000-7000-8000-000000000000";

const makeClock = (initial: Date) => {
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
  slug: "draft-target",
  title: "下書き",
  datetime: "2026-12-01T00:00:00.000Z",
  coverImageId: null,
  summary: null,
  body: "",
  ...patch,
});

test("下書きのタイトル・UTC オフセット付きの日時・カバー・概要を保存し、日時を UTC で返すこと", async () => {
  await using server = await createTestClient();
  const { articles } = server.client.admin;

  await signInAsAdmin(server);

  const [cover = ""] = await insertImages(server, [{}]);
  const created = await articles.create(articleInput());

  const saved = await articles.saveDraft({
    id: created.id,
    baseUpdatedAt: created.updatedAt,
    slug: "winter-morning",
    title: "冬の朝",
    datetime: "2026-12-08T09:30:00+09:00",
    coverImageId: cover,
    summary: "霜の降りた朝に歩いた。",
    body: "# 冬の朝\n",
  });

  expect(saved).toMatchObject({
    status: "draft",
    slug: "winter-morning",
    title: "冬の朝",
    datetime: "2026-12-08T00:30:00.000Z",
    coverImageId: cover,
    summary: "霜の降りた朝に歩いた。",
    body: "# 冬の朝\n",
  });
  expect(await articles.get({ id: created.id })).toEqual(saved);
});

test("下書きを、未入力の値があっても保存し、タグを保ち、内容が変わったときだけ updatedAt を進めること", async () => {
  const { clock, set } = makeClock(new Date("2026-12-01T00:00:00.000Z"));
  await using server = await createTestClient({ clock });
  const { articles, tags } = server.client.admin;

  expect(
    await catchErrorCode(
      articles.saveDraft({
        id: MISSING_ID,
        ...articleInput(),
        baseUpdatedAt: "2026-12-01T00:00:00.000Z",
      }),
    ),
  ).toBe("UNAUTHORIZED");
  await signInAsAdmin(server);

  const created = await articles.create(articleInput());
  const note = await tags.create({ name: "手記" });

  await articles.addTag({ id: created.id, tagId: note.id });

  set(new Date("2026-12-01T01:00:00.000Z"));

  const saved = await articles.saveDraft({
    id: created.id,
    baseUpdatedAt: created.updatedAt,
    slug: "my-",
    title: null,
    datetime: null,
    coverImageId: null,
    summary: null,
    body: "書きかけ",
  });

  expect(saved).toEqual({
    id: created.id,
    status: "draft",
    slug: "my-",
    title: null,
    datetime: null,
    coverImageId: null,
    summary: null,
    body: "書きかけ",
    tags: [note],
    publishedAt: null,
    createdAt: created.createdAt,
    updatedAt: "2026-12-01T01:00:00.000Z",
  });
  expect(await articles.get({ id: created.id })).toEqual(saved);

  set(new Date("2026-12-01T02:00:00.000Z"));

  const unchanged = await articles.saveDraft({
    id: created.id,
    baseUpdatedAt: saved.updatedAt,
    slug: "my-",
    title: null,
    datetime: null,
    coverImageId: null,
    summary: null,
    body: "書きかけ",
  });

  expect(unchanged.updatedAt).toBe("2026-12-01T01:00:00.000Z");
  expect((await articles.list({})).drafts.map((draft) => draft.id)).toEqual([
    created.id,
  ]);

  expect(
    await catchErrorCode(
      articles.saveDraft({
        id: MISSING_ID,
        ...articleInput(),
        baseUpdatedAt: "2026-12-01T00:00:00.000Z",
      }),
    ),
  ).toBe("NOT_FOUND");
});

test("公開中・非公開になった記事への下書きの保存を NOT_DRAFT で断り、内容を変えないこと", async () => {
  const { clock, set } = makeClock(new Date("2026-12-01T00:00:00.000Z"));
  await using server = await createTestClient({ clock });
  await signInAsAdmin(server);
  const { articles } = server.client.admin;

  const created = await articles.create(
    articleInput({ slug: "now-public", title: "公開した記事", body: "本文" }),
  );

  set(new Date("2026-12-01T01:00:00.000Z"));
  await articles.publish({ id: created.id });
  const published = await articles.get({ id: created.id });

  const lateSave = {
    id: created.id,
    ...articleInput({ body: "書きかけ" }),
    baseUpdatedAt: published.updatedAt,
  };

  set(new Date("2026-12-01T02:00:00.000Z"));
  expect(await catchErrorCode(articles.saveDraft(lateSave))).toBe("NOT_DRAFT");
  expect(await articles.get({ id: created.id })).toEqual(published);

  await articles.unpublish({ id: created.id });
  const unpublished = await articles.get({ id: created.id });

  set(new Date("2026-12-01T03:00:00.000Z"));
  expect(await catchErrorCode(articles.saveDraft(lateSave))).toBe("NOT_DRAFT");
  expect(await articles.get({ id: created.id })).toEqual(unpublished);
});

test("元にした後に書き換わった下書きへの保存を STALE で断り、内容を変えないこと", async () => {
  const { clock, set } = makeClock(new Date("2026-12-01T00:00:00.000Z"));
  await using server = await createTestClient({ clock });
  await signInAsAdmin(server);
  const { articles } = server.client.admin;

  const created = await articles.create(articleInput({ body: "開いた本文" }));

  set(new Date("2026-12-01T01:00:00.000Z"));

  const written = await articles.saveDraft({
    id: created.id,
    ...articleInput({ body: "後から開いたタブの本文" }),
    baseUpdatedAt: "2026-12-01T09:00:00.000+09:00", // 同じ時刻なら、書き方が違っても元にした内容とみなす
  });

  set(new Date("2026-12-01T02:00:00.000Z"));

  expect(
    await catchErrorCode(
      articles.saveDraft({
        id: created.id,
        ...articleInput({ body: "放っておいたタブの本文" }),
        baseUpdatedAt: created.updatedAt,
      }),
    ),
  ).toBe("STALE");
  expect(await articles.get({ id: created.id })).toEqual(written);

  const next = await articles.saveDraft({
    id: created.id,
    ...articleInput({ body: "続きの本文" }),
    baseUpdatedAt: written.updatedAt,
  });

  expect(next).toMatchObject({
    body: "続きの本文",
    updatedAt: "2026-12-01T02:00:00.000Z",
  });
});

test("時計が進まないうちに書き換えても、前の版を元にした保存を STALE で断ること", async () => {
  await using server = await createTestClient(); // 時計は止まったまま
  await signInAsAdmin(server);
  const { articles } = server.client.admin;

  const created = await articles.create(articleInput({ body: "開いた本文" }));

  const written = await articles.saveDraft({
    id: created.id,
    ...articleInput({ body: "後から開いたタブの本文" }),
    baseUpdatedAt: created.updatedAt,
  });

  expect(Date.parse(written.updatedAt)).toBeGreaterThan(
    Date.parse(created.updatedAt),
  );
  expect(
    await catchErrorCode(
      articles.saveDraft({
        id: created.id,
        ...articleInput({ body: "放っておいたタブの本文" }),
        baseUpdatedAt: created.updatedAt,
      }),
    ),
  ).toBe("STALE");
  expect(await articles.get({ id: created.id })).toEqual(written);
});

test("時計が戻っても、書き換えた下書きの最終更新日時を前の版より後にすること", async () => {
  const { clock, set } = makeClock(new Date("2026-12-01T01:00:00.000Z"));
  await using server = await createTestClient({ clock });
  await signInAsAdmin(server);
  const { articles } = server.client.admin;

  const created = await articles.create(articleInput({ body: "開いた本文" }));

  set(new Date("2026-12-01T00:00:00.000Z"));

  const written = await articles.saveDraft({
    id: created.id,
    ...articleInput({ body: "時計が戻った後の本文" }),
    baseUpdatedAt: created.updatedAt,
  });

  expect(Date.parse(written.updatedAt)).toBeGreaterThan(
    Date.parse(created.updatedAt),
  );
});
