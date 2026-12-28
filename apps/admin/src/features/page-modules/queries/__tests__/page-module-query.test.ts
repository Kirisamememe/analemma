import { describe, expect, test } from "bun:test";

import { loadPageModule } from "../page-module-query";

import { createFakeApi } from "@/testing/create-fake-api";
import { page } from "@/testing/page-module-samples";

describe("loadPageModule", () => {
  test("ページモジュールを読み、無ければ NOT_FOUND の結果を返す", async () => {
    const found = createFakeApi({
      "admin/pageModules/get": () => ({ output: page }),
    });

    const missing = createFakeApi({
      "admin/pageModules/get": () => ({ error: "NOT_FOUND" }),
    });

    expect(await loadPageModule(found.api, page.id)).toEqual({
      _tag: "Succeeded",
      data: page,
    });
    expect(await loadPageModule(missing.api, page.id)).toMatchObject({
      _tag: "Failed",
      code: "NOT_FOUND",
    });
  });
});
