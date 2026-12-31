import { safe } from "@orpc/client";
import { describe, expect, test } from "bun:test";

import { createFakeApi } from "@/testing/create-fake-api";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";

const ABOUT_ID = "019a0000-0000-7000-8000-000000000001";
const COLOPHON_ID = "019a0000-0000-7000-8000-000000000002";

const setUp = () => {
  const server = createPageModuleRoutes({
    kinds: [
      {
        name: "page",
        label: "基本のページ",
        fields: [
          { key: "body", label: "本文", type: "longText" },
          { key: "note", label: "補足", type: "text", optional: true },
        ],
      },
    ],
    pageModules: [
      {
        kind: "page",
        slug: "about",
        title: "About",
        published: true,
        content: { body: "自己紹介" },
      },
      { kind: "page", slug: "colophon", title: "Colophon" },
    ],
  });

  return { server, api: createFakeApi(server.routes).api };
};

const titles = async (api: ReturnType<typeof setUp>["api"]) =>
  (await api.admin.pageModules.list()).pageModules.map(({ title }) => title);

describe("createPageModuleRoutes", () => {
  test("一覧は作った順に返し、種類のラベルと定義も返す", async () => {
    const { api } = setUp();

    expect(await titles(api)).toEqual(["About", "Colophon"]);
    expect((await api.admin.kinds.list()).kinds).toMatchObject([
      { name: "page", label: "基本のページ" },
    ]);
    expect(await api.admin.kinds.get({ name: "page" })).toMatchObject({
      fields: [
        { key: "body", optional: false },
        { key: "note", optional: true },
      ],
    });
  });

  test("作ったページは非公開で一覧の末尾に加わり、取得すると中身も返る", async () => {
    const { api } = setUp();

    const created = await api.admin.pageModules.create({
      kind: "page",
      slug: "contact",
      title: "Contact",
      content: { body: "連絡先", extra: [1, 2] },
    });

    expect(created).toMatchObject({ published: false, publishedAt: null });
    expect(await titles(api)).toEqual(["About", "Colophon", "Contact"]);
    expect(
      (await api.admin.pageModules.get({ id: created.id })).content,
    ).toEqual({ body: "連絡先", extra: [1, 2] });
  });

  test("作成と更新では、使われている slug を SLUG_TAKEN で断る", async () => {
    const { api } = setUp();
    const content = { body: "本文" };

    expect(
      (
        await safe(
          api.admin.pageModules.create({
            kind: "page",
            slug: "about",
            title: "About 2",
            content,
          }),
        )
      ).error,
    ).toMatchObject({ code: "SLUG_TAKEN" });
    expect(
      (
        await safe(
          api.admin.pageModules.update({
            id: COLOPHON_ID,
            slug: "about",
            title: "Colophon",
            content,
          }),
        )
      ).error,
    ).toMatchObject({ code: "SLUG_TAKEN" });
  });

  test("種類の定義に合わない中身は INVALID_CONTENT で場所を添えて断り、無い種類は UNKNOWN_KIND で断る", async () => {
    const { api } = setUp();

    expect(
      (
        await safe(
          api.admin.pageModules.create({
            kind: "page",
            slug: "contact",
            title: "Contact",
            content: { note: "" },
          }),
        )
      ).error,
    ).toMatchObject({
      code: "INVALID_CONTENT",
      data: { issues: [{ path: ["body"] }, { path: ["note"] }] },
    });
    expect(
      (
        await safe(
          api.admin.pageModules.create({
            kind: "post",
            slug: "contact",
            title: "Contact",
            content: {},
          }),
        )
      ).error,
    ).toMatchObject({ code: "UNKNOWN_KIND" });
  });

  test("更新は中身を丸ごと置き換え、変わったときだけ updatedAt を進める", async () => {
    const { api } = setUp();
    const before = await api.admin.pageModules.get({ id: ABOUT_ID });

    const same = await api.admin.pageModules.update({
      id: ABOUT_ID,
      slug: "about",
      title: "About",
      content: { body: "自己紹介" },
    });

    const changed = await api.admin.pageModules.update({
      id: ABOUT_ID,
      slug: "about-me",
      title: "About me",
      content: { body: "はじめまして" },
    });

    expect(same.updatedAt).toBe(before.updatedAt);
    expect(changed).toMatchObject({
      slug: "about-me",
      title: "About me",
      content: { body: "はじめまして" },
    });
    expect(changed.updatedAt > before.updatedAt).toBe(true);
  });

  test("オブジェクトのキーの順だけが違う中身では、updatedAt を進めない", async () => {
    const { api } = setUp();

    const first = await api.admin.pageModules.update({
      id: ABOUT_ID,
      slug: "about",
      title: "About",
      content: { body: "自己紹介", note: "補足" },
    });

    const reordered = await api.admin.pageModules.update({
      id: ABOUT_ID,
      slug: "about",
      title: "About",
      content: { note: "補足", body: "自己紹介" },
    });

    expect(reordered.updatedAt).toBe(first.updatedAt);
  });

  test("slug の重複と中身の誤りが両方あれば、本物の server と同じく中身の誤りを先に返す", async () => {
    const { api } = setUp();
    const input = { slug: "colophon", title: "About", content: {} };

    expect(
      (await safe(api.admin.pageModules.create({ kind: "page", ...input })))
        .error,
    ).toMatchObject({ code: "INVALID_CONTENT" });
    expect(
      (await safe(api.admin.pageModules.update({ id: ABOUT_ID, ...input })))
        .error,
    ).toMatchObject({ code: "INVALID_CONTENT" });
  });

  test("公開し直しても公開した日時を変えず、非公開に戻すと消す", async () => {
    const { api } = setUp();
    const before = await api.admin.pageModules.get({ id: ABOUT_ID });

    expect(await api.admin.pageModules.publish({ id: ABOUT_ID })).toMatchObject(
      {
        published: true,
        publishedAt: before.publishedAt,
      },
    );
    expect(
      await api.admin.pageModules.unpublish({ id: ABOUT_ID }),
    ).toMatchObject({ published: false, publishedAt: null });
  });

  test("削除したページは一覧から消え、無いページの操作は NOT_FOUND にする", async () => {
    const { api } = setUp();

    await api.admin.pageModules.delete({ id: ABOUT_ID });

    expect(await titles(api)).toEqual(["Colophon"]);

    const results = await Promise.all([
      safe(api.admin.pageModules.get({ id: ABOUT_ID })),
      safe(api.admin.pageModules.publish({ id: ABOUT_ID })),
      safe(api.admin.pageModules.unpublish({ id: ABOUT_ID })),
      safe(api.admin.pageModules.delete({ id: ABOUT_ID })),
      safe(api.admin.kinds.get({ name: "post" })),
    ]);

    expect(results.map(({ error }) => error)).toMatchObject(
      results.map(() => ({ code: "NOT_FOUND" })),
    );
  });

  test("次の1回だけ、決めた応答を返す", async () => {
    const { api, server } = setUp();

    server.replyNext("admin/pageModules/publish", () => ({
      error: "NOT_FOUND",
    }));

    expect(
      (await safe(api.admin.pageModules.publish({ id: COLOPHON_ID }))).error,
    ).toMatchObject({ code: "NOT_FOUND" });
    expect(
      await api.admin.pageModules.publish({ id: COLOPHON_ID }),
    ).toMatchObject({ id: COLOPHON_ID, published: true });
    expect(server.pageModules().map(({ published }) => published)).toEqual([
      true,
      true,
    ]);
  });
});
