import { expect, test } from "bun:test";

import { changePhotoTag } from "../change-photo-tag";

import { createFakeApi } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";

test("画像が消えた後にタグを付けると NOT_FOUND を呼び出し元に返す", async () => {
  const { api } = createFakeApi(createImageRoutes().routes);
  const tag = await api.admin.imageTags.create({ name: "湖" });
  expect(
    await changePhotoTag(api, {
      id: crypto.randomUUID(),
      tagId: tag.id,
      assigned: true,
    }),
  ).toMatchObject({ _tag: "Failed", code: "NOT_FOUND" });
});
