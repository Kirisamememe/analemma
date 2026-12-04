import { expect, test } from "bun:test";

import { loadKind, loadKinds } from "../kinds-query";

import { createFakeApi } from "@/testing/create-fake-api";
import { kind } from "@/testing/page-module-samples";

test("種類の一覧を server から読むこと", async () => {
  const { api, calls } = createFakeApi({
    "admin/kinds/list": () => ({ output: { kinds: [] } }),
  });

  expect(await loadKinds(api)).toEqual({ kinds: [] });
  expect(calls).toEqual(["admin/kinds/list"]);
});

test("指定した名前の種類の定義を読み、無ければ NOT_FOUND の結果を返すこと", async () => {
  const found = createFakeApi({
    "admin/kinds/get": () => ({ output: kind }),
  });

  expect(await loadKind(found.api, kind.name)).toEqual({
    _tag: "Succeeded",
    data: kind,
  });
  expect(found.calls).toEqual(["admin/kinds/get"]);

  const missing = createFakeApi({
    "admin/kinds/get": () => ({ error: "NOT_FOUND" }),
  });

  expect(await loadKind(missing.api, kind.name)).toMatchObject({
    _tag: "Failed",
    code: "NOT_FOUND",
  });
});
