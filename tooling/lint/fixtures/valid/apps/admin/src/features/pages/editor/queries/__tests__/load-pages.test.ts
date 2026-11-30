import { expect, test } from "bun:test";

import { loadPages } from "../load-pages";

import { createFakeApi } from "@/testing/create-fake-api";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";

test("ページモジュールが無ければ空の一覧を返すこと", async () => {
  const { api } = createFakeApi(createPageModuleRoutes({}).routes);
  const result = await loadPages(api);

  expect(result.pages).toEqual([]);
});
