import { expect, test } from "bun:test";

import { changeImageTag } from "../change-image-tag";

import { createFakeApi } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";

test("画像が削除された後にタグを付けると NOT_FOUND を呼び出し元に返す", async () => {
  const { api } = createFakeApi(createImageRoutes().routes);
  const tag = await api.admin.tags.create({ name: "湖" });
  expect(
    await changeImageTag(api, {
      id: crypto.randomUUID(),
      tagId: tag.id,
      assigned: true,
    }),
  ).toMatchObject({ _tag: "Failed", code: "NOT_FOUND" });
});
