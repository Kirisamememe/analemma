import { describe, expect, test } from "bun:test";

import { deletePageModule } from "@/features/page-modules/editor/queries/delete-page-module";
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

describe("deletePageModule", () => {
  test("削除し、もう無いページは NotFound にする", async () => {
    const { api, server, about } = setUp();

    expect(await deletePageModule(api, about)).toEqual({ _tag: "Deleted" });
    expect(server.pageModules().map(({ slug }) => slug)).toEqual(["colophon"]);
    expect(await deletePageModule(api, about)).toEqual({ _tag: "NotFound" });
  });
});
