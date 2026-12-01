import { expect, test } from "bun:test";

import {
  editTag,
  pinTag,
  reorderPinnedTags,
  unpinTag,
} from "@/features/tags/queries/manage-tags";
import { createFakeApi } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";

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
  expect(await editTag(api, { kind: "unpin", ...a })).toMatchObject({
    _tag: "Succeeded",
  });
  expect(await unpinTag(api, b.id)).toMatchObject({ _tag: "Succeeded" });
});
