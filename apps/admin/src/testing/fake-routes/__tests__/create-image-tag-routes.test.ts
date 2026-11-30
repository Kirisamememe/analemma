import { safe } from "@orpc/client";
import { expect, test } from "bun:test";

import { createImageRoutes } from "../create-image-routes";

import { createFakeApi } from "@/testing/create-fake-api";

test("タグの付け外しと管理順を画像・使用枚数に反映する", async () => {
  const library = createImageRoutes([{ title: "写真" }]);
  const { api } = createFakeApi(library.routes);
  const { tags, images } = api.admin;
  const id = library.images()[0]?.id ?? "";
  const a = await tags.create({ name: "風景" });
  const b = await tags.create({ name: "山" });
  await images.addTag({ id, tagId: a.id });
  await images.addTag({ id, tagId: b.id });
  await tags.reorder({ tagIds: [b.id, a.id] });
  expect((await images.get({ id })).tags).toEqual([b, a]);
  expect((await tags.list()).tags.map((tag) => tag.imageCount)).toEqual([1, 1]);
  const [failure] = await safe(tags.delete({ id: b.id }));
  expect(failure).toMatchObject({ code: "TAG_IN_USE" });
  await images.removeTag({ id, tagId: b.id });
  await tags.delete({ id: b.id });
  expect((await images.get({ id })).tags).toEqual([a]);
});
