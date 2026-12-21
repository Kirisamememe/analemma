import { QueryClient } from "@tanstack/react-query";
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { createTag, tagsQueryKey, loadTags, refreshTags } from "../tags-query";

import { useApiCache } from "@/api/server-state/server-state";
import { createFakeApi } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { withQueryClient } from "@/testing/hook-wrappers";

afterEach(cleanup);

test("管理用のタグ一覧を読み、同じ名前での作成は NAME_TAKEN として扱う", async () => {
  const { api } = createFakeApi(createImageRoutes().routes);
  expect(tagsQueryKey()).toEqual(["admin", "tags", "list"]);
  expect(await createTag(api, "山")).toMatchObject({
    _tag: "Succeeded",
    data: { name: "山" },
  });
  expect(await createTag(api, "山")).toMatchObject({
    _tag: "Failed",
    code: "NAME_TAKEN",
  });
  expect(await loadTags(api)).toMatchObject({
    tags: [{ name: "山", imageCount: 0 }],
  });
});

test("タグの変更を、タグを出すすべての一覧に反映する", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const keys = [
    ["admin", "tags", "list"],
    ["admin", "images", "list"],
    ["admin", "images", "get", "a"],
    ["admin", "images", "counts", {}],
    ["admin", "articles", "list"],
    ["admin", "articles", "drafts"],
  ];

  for (const key of keys) {
    client.setQueryData(key, {});
  }

  const { result } = renderHook(() => useApiCache(), {
    wrapper: withQueryClient(client),
  });

  await refreshTags(result.current);

  for (const key of keys) {
    expect(client.getQueryState(key)?.isInvalidated).toBe(true);
  }
});
