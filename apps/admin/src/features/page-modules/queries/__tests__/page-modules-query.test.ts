import { expect, test } from "bun:test";

import { loadPageModules } from "@/features/page-modules/queries/page-modules-query";
import { createFakeApi } from "@/testing/create-fake-api";

test("ページモジュールの一覧を server から読むこと", async () => {
  const { api, calls } = createFakeApi({
    "admin/pageModules/list": () => ({ output: { pageModules: [] } }),
  });

  expect(await loadPageModules(api)).toEqual({ pageModules: [] });
  expect(calls).toEqual(["admin/pageModules/list"]);
});
