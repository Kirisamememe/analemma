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

test("下書きのタイトル・時差付きの日時・カバー・概要を保存し、日時を UTC で返すこと", async () => {
  await using server = await createTestClient();
  const { articles } = server.client.admin;

  await signInAsAdmin(server);

  const [cover = ""] = await insertImages(server, [{}]);
  const created = await articles.create(articleInput());

  const saved = await articles.saveDraft({
    id: created.id,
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

test("下書きを欠けた項目のまま保存し、タグを保ち、内容が変わったときだけ updatedAt を進めること", async () => {
  const { clock, set } = makeClock(new Date("2026-12-01T00:00:00.000Z"));
  await using server = await createTestClient({ clock });
  const { articles, tags } = server.client.admin;

  expect(
    await catchErrorCode(
      articles.saveDraft({ id: MISSING_ID, ...articleInput() }),
    ),
  ).toBe("UNAUTHORIZED");
  await signInAsAdmin(server);

  const created = await articles.create(articleInput());
  const note = await tags.create({ name: "手記" });

  await articles.addTag({ id: created.id, tagId: note.id });

  set(new Date("2026-12-01T01:00:00.000Z"));

  const saved = await articles.saveDraft({
    id: created.id,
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
    slug: "my-",
    title: null,
    datetime: null,
    coverImageId: null,
    summary: null,
    body: "書きかけ",
  });

  expect(unchanged.updatedAt).toBe("2026-12-01T01:00:00.000Z");
  expect((await articles.drafts()).drafts.map((draft) => draft.id)).toEqual([
    created.id,
  ]);

  expect(
    await catchErrorCode(
      articles.saveDraft({ id: MISSING_ID, ...articleInput() }),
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
  const lateSave = { id: created.id, ...articleInput({ body: "書きかけ" }) };

  set(new Date("2026-12-01T02:00:00.000Z"));
  expect(await catchErrorCode(articles.saveDraft(lateSave))).toBe("NOT_DRAFT");
  expect(await articles.get({ id: created.id })).toEqual(published);

  await articles.unpublish({ id: created.id });
  const unpublished = await articles.get({ id: created.id });

  set(new Date("2026-12-01T03:00:00.000Z"));
  expect(await catchErrorCode(articles.saveDraft(lateSave))).toBe("NOT_DRAFT");
  expect(await articles.get({ id: created.id })).toEqual(unpublished);
});
