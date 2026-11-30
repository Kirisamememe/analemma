import { describe, expect, test } from "bun:test";

import { setPublication } from "@/features/page-modules/list/queries/page-module-actions";
import { createFakeApi } from "@/testing/create-fake-api";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";

const setUp = () => {
  const server = createPageModuleRoutes({
    kinds: [{ name: "page", label: "基本のページ", fields: [] }],
    pageModules: [
      { kind: "page", slug: "about", title: "About" },
      { kind: "page", slug: "colophon", title: "Colophon", published: true },
    ],
  });

  const [about, colophon] = server.pageModules().map(({ id }) => id);

  return {
    server,
    api: createFakeApi(server.routes).api,
    about: about ?? "",
    colophon: colophon ?? "",
  };
};

const MISSING_ID = "019a0000-0000-7000-8000-0000000000ff";

describe("setPublication", () => {
  test("公開と非公開を切り替え、無いページは NotFound にする", async () => {
    const { api, server, about, colophon } = setUp();

    expect(await setPublication(api, { id: about, published: true })).toEqual({
      _tag: "Published",
    });
    expect(
      await setPublication(api, { id: colophon, published: false }),
    ).toEqual({
      _tag: "Unpublished",
    });
    expect(server.pageModules().map(({ published }) => published)).toEqual([
      true,
      false,
    ]);
    expect(
      await setPublication(api, { id: MISSING_ID, published: true }),
    ).toEqual({
      _tag: "NotFound",
    });
  });
});
