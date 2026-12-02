import { expect, test } from "bun:test";

import { createTag, tagsQueryKey, loadTags } from "../tags-query";

import { createFakeApi } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";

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
