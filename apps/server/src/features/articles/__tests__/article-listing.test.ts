import { expect, test } from "bun:test";

import type { ContractInputs } from "@analemma/contract";

import { createTestClient, signInAsAdmin } from "@/test-client";

type ArticleInput = ContractInputs["admin"]["articles"]["create"];

const complete: ArticleInput = {
  slug: "complete",
  title: "そろった記事",
  datetime: "2026-12-01T00:00:00.000Z",
  coverImageId: null,
  summary: null,
  body: "本文",
};

const empty: ArticleInput = {
  ...complete,
  slug: null,
  title: null,
  datetime: null,
};

const settle = (call: Promise<unknown>): Promise<unknown> =>
  call.catch((error: unknown) => error);

test("下書きは、slug・タイトル・日時が無くても、slug の書式が合わず重なっていても保存できること", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);
  const api = server.client.admin.articles;

  const blank = await api.create(empty);

  expect(blank).toMatchObject({
    status: "draft",
    slug: null,
    title: null,
    datetime: null,
  });
  expect(await api.get({ id: blank.id })).toEqual(blank);
  expect((await api.drafts()).drafts).toMatchObject([
    { id: blank.id, title: null },
  ]);

  const published = await api.create({ ...complete, slug: "taken" });

  await api.publish({ id: published.id });

  for (const slug of ["taken", "taken", "Bad_Slug", "my-"]) {
    expect(await api.create({ ...complete, slug })).toMatchObject({
      status: "draft",
      slug,
    });
  }

  expect(
    await api.update({
      id: blank.id,
      baseUpdatedAt: blank.updatedAt,
      ...complete,
      slug: "taken",
    }),
  ).toMatchObject({ slug: "taken", title: complete.title });
});

test("下書きの slug・タイトル・日時を null に戻せ、変えずに保存し直しても updatedAt は進まないこと", async () => {
  const state = { now: new Date("2026-12-01T00:00:00.000Z") };
  await using server = await createTestClient({
    clock: { now: () => state.now },
  });
  await signInAsAdmin(server);
  const api = server.client.admin.articles;

  const draft = await api.create(complete);

  state.now = new Date("2026-12-01T01:00:00.000Z");

  const cleared = await api.update({
    id: draft.id,
    baseUpdatedAt: draft.updatedAt,
    ...empty,
  });

  expect(cleared).toMatchObject({
    slug: null,
    title: null,
    datetime: null,
    updatedAt: "2026-12-01T01:00:00.000Z",
  });

  state.now = new Date("2026-12-01T02:00:00.000Z");

  expect(
    await api.update({
      id: draft.id,
      baseUpdatedAt: cleared.updatedAt,
      ...empty,
    }),
  ).toEqual(cleared);
});

test("下書きを公開中・非公開にするときは、足りない項目と、slug の書式と重なりを確かめること", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);
  const api = server.client.admin.articles;

  const blank = await api.create(empty);

  expect(await settle(api.publish({ id: blank.id }))).toMatchObject({
    code: "INCOMPLETE_ARTICLE",
    data: { fields: ["slug", "title", "datetime"] },
  });

  const badSlug = await api.create({ ...complete, slug: "Bad_Slug" });

  expect(await settle(api.unpublish({ id: badSlug.id }))).toMatchObject({
    code: "INCOMPLETE_ARTICLE",
    data: { fields: ["slug"] },
  });

  const owner = await api.create({ ...complete, slug: "taken" });
  const rival = await api.create({ ...complete, slug: "taken" });

  await api.unpublish({ id: owner.id });

  expect(await settle(api.publish({ id: rival.id }))).toMatchObject({
    code: "SLUG_TAKEN",
  });
  expect(await api.get({ id: rival.id })).toMatchObject({ status: "draft" });

  await api.update({
    id: rival.id,
    baseUpdatedAt: rival.updatedAt,
    ...complete,
    slug: "renamed",
  });

  expect(await api.publish({ id: rival.id })).toMatchObject({
    status: "published",
    slug: "renamed",
  });
});

test("公開中・非公開の記事の書き換えは、足りない項目と、slug の書式と重なりを確かめること", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);
  const api = server.client.admin.articles;

  const target = await api.create(complete);
  const base = { id: target.id, baseUpdatedAt: target.updatedAt };
  const other = await api.create({ ...complete, slug: "other" });

  await api.publish({ id: target.id });
  await api.unpublish({ id: other.id });
  await api.create({ ...complete, slug: "draft-only" });

  for (const [patch, fields] of [
    [{ title: null }, ["title"]],
    [{ slug: "Bad_Slug", datetime: null }, ["slug", "datetime"]],
    [{ slug: null }, ["slug"]],
  ] as const) {
    expect(
      await settle(api.update({ ...base, ...complete, ...patch })),
    ).toMatchObject({ code: "INCOMPLETE_ARTICLE", data: { fields } });
  }

  expect(
    await settle(api.update({ ...base, ...complete, slug: "other" })),
  ).toMatchObject({ code: "SLUG_TAKEN" });
  expect(
    await api.update({ ...base, ...complete, slug: "draft-only" }),
  ).toMatchObject({ status: "published", slug: "draft-only" });
});
