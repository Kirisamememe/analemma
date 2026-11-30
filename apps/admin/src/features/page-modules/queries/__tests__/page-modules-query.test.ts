import { expect, test } from "bun:test";

import {
  loadPageModules,
  loadKinds,
} from "@/features/page-modules/queries/page-modules-query";
import { createFakeApi } from "@/testing/create-fake-api";

test("ページモジュールの一覧を server から読むこと", async () => {
  const { api, calls } = createFakeApi({
    "admin/pageModules/list": () => ({ output: { pageModules: [] } }),
  });

  expect(await loadPageModules(api)).toEqual({ pageModules: [] });
  expect(calls).toEqual(["admin/pageModules/list"]);
});

test("種類の一覧を server から読むこと", async () => {
  const { api, calls } = createFakeApi({
    "admin/kinds/list": () => ({ output: { kinds: [] } }),
  });

  expect(await loadKinds(api)).toEqual({ kinds: [] });
  expect(calls).toEqual(["admin/kinds/list"]);
});
