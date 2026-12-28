import { QueryClient } from "@tanstack/react-query";
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { useApiCache } from "@/api/server-state/server-state";
import {
  editTag,
  pinTag,
  refreshTags,
  reorderPinnedTags,
  unpinTag,
} from "@/features/tags/queries/manage-tags";
import { createFakeApi } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { withQueryClient } from "@/testing/hook-wrappers";

afterEach(cleanup);

test("使用中のタグの削除と、削除済みのタグの改名は拒まれる", async () => {
  const tag = { id: crypto.randomUUID(), name: "山" };
  const removed = { id: crypto.randomUUID(), name: "川" };
  const server = createImageRoutes({ tags: [tag], images: [{ tags: [tag] }] });
  const { api } = createFakeApi(server.routes);
  expect(await editTag(api, { kind: "delete", ...tag })).toMatchObject({
    code: "TAG_IN_USE",
  });
  expect(
    await editTag(api, { kind: "rename", id: removed.id, name: "川辺" }),
  ).toMatchObject({ code: "NOT_FOUND" });
});

test("固定・解除・並べ替えの想定内の失敗を仕分ける", async () => {
  const a = { id: crypto.randomUUID(), name: "山" };
  const b = { id: crypto.randomUUID(), name: "海" };
  const missing = crypto.randomUUID();
  const server = createImageRoutes({ tags: [a, b] });
  const { api } = createFakeApi(server.routes);

  expect(await pinTag(api, a.id)).toMatchObject({ _tag: "Succeeded" });
  expect(await pinTag(api, b.id)).toMatchObject({ _tag: "Succeeded" });
  expect(await pinTag(api, missing)).toMatchObject({ code: "NOT_FOUND" });
  expect(await unpinTag(api, missing)).toMatchObject({ code: "NOT_FOUND" });
  expect(await reorderPinnedTags(api, [a.id])).toMatchObject({
    code: "ORDER_MISMATCH",
  });
  expect(await reorderPinnedTags(api, [b.id, a.id])).toMatchObject({
    _tag: "Succeeded",
  });
  expect(await unpinTag(api, a.id)).toMatchObject({ _tag: "Succeeded" });
  expect(await unpinTag(api, b.id)).toMatchObject({ _tag: "Succeeded" });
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
    ["admin", "articles", "list", "all"],
    ["admin", "articles", "list", "listed"],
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
