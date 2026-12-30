import { expect, test } from "bun:test";

import {
  createTag,
  loadTags,
  TAG_LISTS_KEY,
  TAG_USAGE_KEY,
  tagsKey,
} from "../tags-query";

import { createFakeApi } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";

test("管理用のタグ一覧を読み、同じ名前での作成は NAME_TAKEN として扱う", async () => {
  const { api } = createFakeApi(createImageRoutes().routes);
  expect(await createTag(api, "山")).toMatchObject({
    _tag: "Succeeded",
    data: { name: "山" },
  });
  expect(await createTag(api, "山")).toMatchObject({
    _tag: "Failed",
    code: "NAME_TAKEN",
  });
  expect((await loadTags(api, "articles")).tags).toMatchObject([
    { name: "山", pinned: false },
  ]);
});

test("どのタグの一覧のキーも、まとめて取り直すキーで始まり、互いに重ならない", () => {
  const keys = [tagsKey("images"), tagsKey("articles"), TAG_USAGE_KEY];

  for (const key of keys) {
    expect(key.slice(0, TAG_LISTS_KEY.length)).toEqual([...TAG_LISTS_KEY]);
  }

  expect(new Set(keys.map((key) => key.join("/"))).size).toBe(keys.length);
});
