import { expect, test } from "bun:test";

import {
  createImageTag,
  imageTagsQueryKey,
  loadImageTags,
} from "../image-tags-query";

import { createFakeApi } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";

test("管理用のタグ一覧を読み、同じ名前での作成は NAME_TAKEN として扱う", async () => {
  const { api } = createFakeApi(createImageRoutes().routes);
  expect(imageTagsQueryKey()).toEqual(["admin", "imageTags", "list"]);
  expect(await createImageTag(api, "山")).toMatchObject({
    _tag: "Succeeded",
    data: { name: "山" },
  });
  expect(await createImageTag(api, "山")).toMatchObject({
    _tag: "Failed",
    code: "NAME_TAKEN",
  });
  expect(await loadImageTags(api)).toMatchObject({
    tags: [{ name: "山", imageCount: 0 }],
  });
});
