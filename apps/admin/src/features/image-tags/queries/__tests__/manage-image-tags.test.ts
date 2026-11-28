import { expect, test } from "bun:test";

import {
  editImageTag,
  reorderImageTags,
} from "@/features/image-tags/queries/manage-image-tags";
import { createFakeApi } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";

test("使用中のタグの削除、削除済みのタグの改名、古い順序での並べ替えは拒まれる", async () => {
  const tag = { id: crypto.randomUUID(), name: "山" };
  const removed = { id: crypto.randomUUID(), name: "川" };
  const server = createImageRoutes({ tags: [tag], images: [{ tags: [tag] }] });
  const { api } = createFakeApi(server.routes);
  expect(await editImageTag(api, { kind: "delete", ...tag })).toMatchObject({
    code: "TAG_IN_USE",
  });
  expect(
    await editImageTag(api, { kind: "rename", id: removed.id, name: "川辺" }),
  ).toMatchObject({ code: "NOT_FOUND" });
  expect(await reorderImageTags(api, [])).toMatchObject({
    code: "ORDER_MISMATCH",
  });
});
