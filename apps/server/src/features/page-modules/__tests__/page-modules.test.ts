import { describe, expect, test } from "bun:test";

import type {
  PageModuleContent,
  KindDefinitionInput,
} from "@analemma/contract";

import {
  SUCCEEDED,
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
    { key: "born", label: "生まれた日", type: "date", optional: true },
    {
      key: "links",
      label: "リンク",
      type: "repeat",
      fields: [{ key: "url", label: "URL", type: "url" }],
    },
  ],
};

const content = { headline: "こんにちは", links: [] };

/** 書き換えで、既定から変える値。 */
type PageChange = {
  /** 送る slug。 */
  readonly slug?: string;
  /** 送る中身。 */
  readonly content?: PageModuleContent;
};

describe("ページモジュールを作る", () => {
  test("種類を選んで作ると、公開していないページになること", async () => {
    await using server = await createTestClient();

    await prepareTestKinds(server, [profile]);

    const admin = server.client.admin.pageModules;

    const first = await admin.create({
      kind: "profile",
      slug: "about",
      title: " 自己紹介 ",
      content,
    });

    const second = await admin.create({
      kind: "profile",
      slug: "now",
      title: "いま",
      content: { ...content, born: "2000-01-01" },
    });

    expect(first).toEqual({
      id: first.id,
      kind: "profile",
      slug: "about",
      title: "自己紹介",
      published: false,
      publishedAt: null,
      createdAt: TEST_NOW.toISOString(),
      updatedAt: TEST_NOW.toISOString(),
      content,
    });
    expect(await admin.get({ id: second.id })).toEqual(second);
    expect((await admin.list()).pageModules.map(({ slug }) => slug)).toEqual([
      "about",
      "now",
    ]);
    expect(
      await catchErrorCode(
        server
          .internal()
          .public.pageModules.get({ kind: "profile", slug: "about" }),
      ),
    ).toBe("NOT_FOUND");
  });

  test("中身が種類の定義に合わなければ、合わない場所を添えて INVALID_CONTENT で断ること", async () => {
    await using server = await createTestClient();

    await prepareTestKinds(server, [profile]);

    const error = await server.client.admin.pageModules
      .create({
        kind: "profile",
        slug: "about",
        title: "自己紹介",
        content: { headline: "", links: [{ url: "ftp://example.com" }] },
      })
      .catch((error_: unknown) => error_);

    expect(error).toMatchObject({
      code: "INVALID_CONTENT",
      data: {
        issues: [
          { path: ["headline"], code: "too_small" },
          { path: ["links", 0, "url"], code: "invalid_format" },
        ],
      },
    });
    expect((await server.client.admin.pageModules.list()).pageModules).toEqual(
      [],
    );
  });

  test("無い種類は UNKNOWN_KIND、使われている slug は SLUG_TAKEN で断ること", async () => {
    await using server = await createTestClient();

    await prepareTestKinds(server, [profile]);

    const create = async (kind: string, slug: string): Promise<string> =>
      catchErrorCode(
        server.client.admin.pageModules.create({
          kind,
          slug,
          title: "タイトル",
          content,
        }),
      );

    expect(await create("nothing", "about")).toBe("UNKNOWN_KIND");
    expect(await create("profile", "about")).toBe(SUCCEEDED);
    expect(await create("profile", "about")).toBe("SLUG_TAKEN");
    expect(await create("profile", "About")).toBe("BAD_REQUEST");
  });
});

describe("ページモジュールを書き換える", () => {
  test("タイトル・slug・中身を書き換え、更新した日時を進めること", async () => {
    let now = TEST_NOW;
    await using server = await createTestClient({ clock: { now: () => now } });

    await prepareTestKinds(server, [profile]);

    const admin = server.client.admin.pageModules;

    const page = await admin.create({
      kind: "profile",
      slug: "about",
      title: "自己紹介",
      content,
    });

    now = new Date(TEST_NOW.getTime() + 60_000);

    const updated = await admin.update({
      id: page.id,
      slug: "about-me",
      title: "私について",
      content: { headline: "やあ", links: [{ url: "https://example.com" }] },
    });

    expect(updated).toEqual({
      ...page,
      slug: "about-me",
      title: "私について",
      updatedAt: now.toISOString(),
      content: { headline: "やあ", links: [{ url: "https://example.com" }] },
    });
  });

  test("同じ値のまま保存し直しても、更新した日時を進めないこと", async () => {
    let now = TEST_NOW;
    await using server = await createTestClient({ clock: { now: () => now } });

    await prepareTestKinds(server, [profile]);

    const admin = server.client.admin.pageModules;

    const page = await admin.create({
      kind: "profile",
      slug: "about",
      title: "自己紹介",
      content,
    });

    now = new Date(TEST_NOW.getTime() + 60_000);

    const saved = await admin.update({
      id: page.id,
      slug: page.slug,
      title: page.title,
      content: page.content,
    });

    expect(saved.updatedAt).toBe(TEST_NOW.toISOString());
  });

  test("無いページは NOT_FOUND、ほかのページの slug は SLUG_TAKEN、合わない中身は INVALID_CONTENT にすること", async () => {
    await using server = await createTestClient();

    await prepareTestKinds(server, [profile]);

    const admin = server.client.admin.pageModules;

    const about = await admin.create({
      kind: "profile",
      slug: "about",
      title: "自己紹介",
      content,
    });

    await admin.create({
      kind: "profile",
      slug: "now",
      title: "いま",
      content,
    });

    const update = async (id: string, change: PageChange): Promise<string> =>
      catchErrorCode(
        admin.update({
          id,
          slug: change.slug ?? "about",
          title: "自己紹介",
          content: change.content ?? content,
        }),
      );

    expect(await update("0190b5e0-0000-7000-8000-000000000000", {})).toBe(
      "NOT_FOUND",
    );
    expect(await update(about.id, { slug: "now" })).toBe("SLUG_TAKEN");
    expect(await update(about.id, { content: { links: [] } })).toBe(
      "INVALID_CONTENT",
    );
    expect(await update(about.id, {})).toBe(SUCCEEDED);
  });
});

describe("ページモジュールを削除する", () => {
  test("削除したページは一覧から消え、もう一度削除すると NOT_FOUND になること", async () => {
    await using server = await createTestClient();

    await prepareTestKinds(server, [profile]);

    const admin = server.client.admin.pageModules;

    const page = await admin.create({
      kind: "profile",
      slug: "about",
      title: "自己紹介",
      content,
    });

    await admin.delete({ id: page.id });

    expect((await admin.list()).pageModules).toEqual([]);
    expect(await catchErrorCode(admin.delete({ id: page.id }))).toBe(
      "NOT_FOUND",
    );
  });
});

describe("ページモジュールの一覧の並び", () => {
  test("作った日時の順に並べ、同じ日時なら ID の順に並べること", async () => {
    let now = TEST_NOW;
    await using server = await createTestClient({ clock: { now: () => now } });

    await prepareTestKinds(server, [profile]);

    const admin = server.client.admin.pageModules;

    const create = async (slug: string, at: Date): Promise<void> => {
      now = at;
      await admin.create({ kind: "profile", slug, title: slug, content });
    };

    const later = new Date(TEST_NOW.getTime() + 60_000);

    await create("c", TEST_NOW);
    await create("a", later);
    await create("b", later);
    await create("d", TEST_NOW);

    expect((await admin.list()).pageModules.map(({ slug }) => slug)).toEqual([
      "c",
      "d",
      "a",
      "b",
    ]);
  });
});
