import { describe, expect, test } from "bun:test";

import type { KindDefinitionInput } from "@analemma/contract";

import {
  catchErrorCode,
  TEST_NOW,
  createTestClient,
  prepareTestKinds,
} from "@/test-client";

const profile: KindDefinitionInput = {
  name: "profile",
  label: "自己紹介",
  fields: [
    { key: "headline", label: "見出し", type: "text" },
    { key: "note", label: "メモ", type: "text", optional: true },
  ],
};

const colophon: KindDefinitionInput = {
  name: "colophon",
  label: "このサイトについて",
  fields: [{ key: "body", label: "本文", type: "longText" }],
};

const minutesLater = (minutes: number): Date =>
  new Date(TEST_NOW.getTime() + minutes * 60_000);

describe("ページモジュールの公開", () => {
  test("公開すると公開 API から読め、非公開に戻すと無いものになること", async () => {
    let now = TEST_NOW;
    await using server = await createTestClient({ clock: { now: () => now } });

    await prepareTestKinds(server, [profile]);

    const admin = server.client.admin.pageModules;

    const page = await admin.create({
      kind: "profile",
      slug: "about",
      title: "自己紹介",
      content: { headline: "こんにちは" },
    });

    const get = async (): Promise<string> =>
      catchErrorCode(
        server
          .internal()
          .public.pageModules.get({ kind: "profile", slug: "about" }),
      );

    now = new Date(TEST_NOW.getTime() + 60_000);

    expect(await admin.publish({ id: page.id })).toMatchObject({
      published: true,
      publishedAt: now.toISOString(),
    });
    expect(
      await server
        .internal()
        .public.pageModules.get({ kind: "profile", slug: "about" }),
    ).toEqual({
      kind: "profile",
      slug: "about",
      title: "自己紹介",
      publishedAt: now.toISOString(),
      updatedAt: TEST_NOW.toISOString(),
      content: { headline: "こんにちは" },
    });

    const publishedAt = now;

    now = new Date(TEST_NOW.getTime() + 120_000);

    expect((await admin.publish({ id: page.id })).publishedAt).toBe(
      publishedAt.toISOString(),
    );
    expect(await admin.unpublish({ id: page.id })).toMatchObject({
      published: false,
      publishedAt: null,
    });
    expect(await get()).toBe("NOT_FOUND");
    expect(
      await catchErrorCode(
        admin.publish({ id: "0190b5e0-0000-7000-8000-000000000000" }),
      ),
    ).toBe("NOT_FOUND");
  });

  test("種類が違えば、公開していても無いものとして返すこと", async () => {
    await using server = await createTestClient();

    await prepareTestKinds(server, [profile, colophon]);

    const admin = server.client.admin.pageModules;

    const page = await admin.create({
      kind: "profile",
      slug: "about",
      title: "自己紹介",
      content: { headline: "こんにちは" },
    });

    await admin.publish({ id: page.id });

    expect(
      await catchErrorCode(
        server
          .internal()
          .public.pageModules.get({ kind: "colophon", slug: "about" }),
      ),
    ).toBe("NOT_FOUND");
  });

  test("一覧は、公開しているページだけを作った日時の順に返し、種類で絞れること", async () => {
    let now = TEST_NOW;
    await using server = await createTestClient({ clock: { now: () => now } });

    await prepareTestKinds(server, [profile, colophon]);

    const admin = server.client.admin.pageModules;

    now = minutesLater(2);

    const about = await admin.create({
      kind: "profile",
      slug: "about",
      title: "自己紹介",
      content: { headline: "こんにちは" },
    });

    now = minutesLater(0);

    const site = await admin.create({
      kind: "colophon",
      slug: "colophon",
      title: "このサイトについて",
      content: { body: "Bun で動く。" },
    });

    now = minutesLater(1);

    const guide = await admin.create({
      kind: "profile",
      slug: "guide",
      title: "案内",
      content: { headline: "ようこそ" },
    });

    await admin.create({
      kind: "profile",
      slug: "draft",
      title: "下書き",
      content: { headline: "まだ" },
    });

    now = minutesLater(5);
    await admin.publish({ id: guide.id });
    now = minutesLater(6);
    await admin.publish({ id: about.id });
    now = minutesLater(7);
    await admin.publish({ id: site.id });

    const list = server.internal().public.pageModules.list;

    expect((await list({})).pageModules.map(({ slug }) => slug)).toEqual([
      "colophon",
      "guide",
      "about",
    ]);
    expect(await list({ kind: "profile" })).toEqual({
      pageModules: [
        {
          kind: "profile",
          slug: "guide",
          title: "案内",
          publishedAt: minutesLater(5).toISOString(),
          updatedAt: minutesLater(1).toISOString(),
        },
        {
          kind: "profile",
          slug: "about",
          title: "自己紹介",
          publishedAt: minutesLater(6).toISOString(),
          updatedAt: minutesLater(2).toISOString(),
        },
      ],
    });
  });

  test("必須のフィールドを削除した定義を送っても、公開 API は保存した中身をそのまま返すこと", async () => {
    await using server = await createTestClient();
    const token = await prepareTestKinds(server, [profile]);
    const admin = server.client.admin.pageModules;

    const page = await admin.create({
      kind: "profile",
      slug: "about",
      title: "自己紹介",
      content: { headline: "こんにちは", note: "メモ" },
    });

    await admin.publish({ id: page.id });
    await server.internal(token).deploy.kinds.push({
      kinds: [{ ...profile, fields: profile.fields.slice(1) }],
    });

    expect(
      (
        await server
          .internal()
          .public.pageModules.get({ kind: "profile", slug: "about" })
      ).content,
    ).toEqual({ headline: "こんにちは", note: "メモ" });
  });
});
