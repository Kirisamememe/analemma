import { expect, test } from "bun:test";

import type { ContractInputs } from "@analemma/contract";

import { catchErrorCode, createTestClient, signInAsAdmin } from "@/test-client";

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
  slug: "update-target",
  title: "開いた記事",
  datetime: "2026-12-01T00:00:00.000Z",
  coverImageId: null,
  summary: null,
  body: "開いた本文",
  ...patch,
});

test("元にした後に書き換わった公開中・非公開の記事の書き換えを STALE で断り、内容を変えないこと", async () => {
  const { clock, set } = makeClock(new Date("2026-12-01T00:00:00.000Z"));
  await using server = await createTestClient({ clock });
  await signInAsAdmin(server);
  const { articles } = server.client.admin;

  const created = await articles.create(articleInput());

  await articles.publish({ id: created.id });
  set(new Date("2026-12-01T01:00:00.000Z"));

  const written = await articles.update({
    id: created.id,
    ...articleInput({ body: "後から開いたタブの本文" }),
    baseUpdatedAt: "2026-12-01T09:00:00.000+09:00", // 同じ時刻なら、書き方が違っても元にした内容とみなす
  });

  set(new Date("2026-12-01T02:00:00.000Z"));

  const lateUpdate = {
    id: created.id,
    ...articleInput({ body: "放っておいたタブの本文" }),
    baseUpdatedAt: created.updatedAt,
  };

  expect(await catchErrorCode(articles.update(lateUpdate))).toBe("STALE");
  expect(await articles.get({ id: created.id })).toEqual(written);

  await articles.unpublish({ id: created.id });
  expect(await catchErrorCode(articles.update(lateUpdate))).toBe("STALE");
  expect(await articles.get({ id: created.id })).toMatchObject({
    status: "unpublished",
    body: "後から開いたタブの本文",
    updatedAt: written.updatedAt,
  });

  const next = await articles.update({
    ...lateUpdate,
    baseUpdatedAt: written.updatedAt, // 公開・非公開では最終更新日時が進まないので、同じ版のまま書ける
  });

  expect(next).toMatchObject({
    status: "unpublished",
    body: "放っておいたタブの本文",
    updatedAt: "2026-12-01T02:00:00.000Z",
  });
});

test("古い内容の書き換えは、足りない項目や slug の重なりがあっても STALE で断ること", async () => {
  await using server = await createTestClient(); // 時計は止まったまま
  await signInAsAdmin(server);
  const { articles } = server.client.admin;

  const rival = await articles.create(articleInput({ slug: "taken" }));
  const created = await articles.create(articleInput());

  await articles.publish({ id: rival.id });
  await articles.publish({ id: created.id });

  const written = await articles.update({
    id: created.id,
    ...articleInput({ body: "後から開いたタブの本文" }),
    baseUpdatedAt: created.updatedAt,
  });

  expect(Date.parse(written.updatedAt)).toBeGreaterThan(
    Date.parse(created.updatedAt),
  );

  for (const patch of [{ title: null }, { slug: "taken" }]) {
    expect(
      await catchErrorCode(
        articles.update({
          id: created.id,
          ...articleInput(patch),
          baseUpdatedAt: created.updatedAt,
        }),
      ),
    ).toBe("STALE");
  }

  expect(await articles.get({ id: created.id })).toEqual(written);
});

test("同じ版を元にした書き換えが INCOMPLETE_ARTICLE・SLUG_TAKEN で止まったとき、内容を変えないこと", async () => {
  const { clock, set } = makeClock(new Date("2026-12-01T00:00:00.000Z"));
  await using server = await createTestClient({ clock });
  await signInAsAdmin(server);
  const { articles } = server.client.admin;

  const rival = await articles.create(articleInput({ slug: "taken" }));
  const created = await articles.create(articleInput());

  await articles.unpublish({ id: rival.id });
  await articles.publish({ id: created.id });

  const published = await articles.get({ id: created.id });

  set(new Date("2026-12-01T01:00:00.000Z"));

  for (const [patch, code] of [
    [{ title: null }, "INCOMPLETE_ARTICLE"],
    [{ slug: "Bad_Slug" }, "INCOMPLETE_ARTICLE"],
    [{ slug: "taken" }, "SLUG_TAKEN"],
  ] as const) {
    expect(
      await catchErrorCode(
        articles.update({
          id: created.id,
          ...articleInput({ body: "書きかけ", ...patch }),
          baseUpdatedAt: published.updatedAt,
        }),
      ),
    ).toBe(code);
    expect(await articles.get({ id: created.id })).toEqual(published);
  }

  expect(
    await articles.update({
      id: created.id,
      ...articleInput({ body: "書きかけ" }),
      baseUpdatedAt: published.updatedAt, // 断られた書き換えは版を進めないので、同じ版のまま書ける
    }),
  ).toMatchObject({
    status: "published",
    body: "書きかけ",
    updatedAt: "2026-12-01T01:00:00.000Z",
  });
});
