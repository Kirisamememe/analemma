import { safe } from "@orpc/client";
import { expect, test } from "bun:test";

import { createImageRoutes } from "../create-image-routes";
import { createTagRoutes } from "../create-tag-routes";

import { loadTagUsage } from "@/features/tags/queries/manage-tags";
import { createFakeApi } from "@/testing/create-fake-api";

test("タグの付け外しを画像・使用枚数に反映し、画像の多い順、同じなら作った順に並べる", async () => {
  const library = createImageRoutes([{ title: "画像" }, { title: "別の画像" }]);
  const { api } = createFakeApi(library.routes);
  const { tags, images } = api.admin;
  const [id = "", other = ""] = library.images().map((image) => image.id);
  const a = await tags.create({ name: "風景" });
  const b = await tags.create({ name: "山" });
  await images.addTag({ id, tagId: b.id });
  await images.addTag({ id, tagId: a.id });
  expect((await images.get({ id })).tags).toEqual([a, b]);
  await images.addTag({ id: other, tagId: b.id });
  expect((await images.get({ id })).tags).toEqual([b, a]);
  expect((await loadTagUsage(api)).map(({ usage }) => usage.images)).toEqual([
    2, 1,
  ]);
  await images.delete({ id: other });
  expect((await images.get({ id })).tags).toEqual([a, b]);
  const [failure] = await safe(tags.delete({ id: b.id }));
  expect(failure).toMatchObject({ code: "TAG_IN_USE" });
  await images.removeTag({ id, tagId: b.id });
  await tags.delete({ id: b.id });
  expect((await images.get({ id })).tags).toEqual([a]);
});

test("固定タグを固定した順に先に並べ、すべての固定タグを含む並びだけで並べ直す", async () => {
  const library = createImageRoutes([{ title: "画像" }]);
  const { api } = createFakeApi(library.routes);
  const { tags, images } = api.admin;
  const id = library.images()[0]?.id ?? "";
  const a = await tags.create({ name: "風景" });
  const b = await tags.create({ name: "山" });
  const c = await tags.create({ name: "海" });
  await images.addTag({ id, tagId: a.id });
  await images.addTag({ id, tagId: c.id });
  await tags.pin({ id: c.id });
  await tags.pin({ id: b.id });
  await tags.pin({ id: c.id });

  const listed = async () =>
    (await tags.list({ scope: "images" })).tags.map(({ name, pinned }) => ({
      name,
      pinned,
    }));

  expect(await listed()).toEqual([
    { name: "海", pinned: true },
    { name: "山", pinned: true },
    { name: "風景", pinned: false },
  ]);
  expect((await images.get({ id })).tags).toEqual([c, a]);
  const [failure] = await safe(tags.reorderPinned({ tagIds: [b.id] }));
  expect(failure).toMatchObject({ code: "ORDER_MISMATCH" });
  await tags.reorderPinned({ tagIds: [b.id, c.id] });
  await tags.unpin({ id: b.id });
  expect((await listed()).map(({ name }) => name)).toEqual([
    "海",
    "風景",
    "山",
  ]);
  const [missing] = await safe(tags.pin({ id: crypto.randomUUID() }));
  expect(missing).toMatchObject({ code: "NOT_FOUND" });
});

test("素材ごとの使用件数で並べ、どこかで使っているタグの削除と、ページモジュールが使う固定タグの解除を断る", async () => {
  const photo = { id: "019b0000-0000-7000-8000-000000000001", name: "写真" };
  const diary = { id: "019b0000-0000-7000-8000-000000000002", name: "手記" };
  const front = { id: "019b0000-0000-7000-8000-000000000003", name: "トップ" };

  const { api } = createFakeApi(
    createTagRoutes({
      tags: [photo, diary, front],
      pinned: [front.id],
      uses: {
        images: () => [[photo.id]],
        articles: () => [[diary.id], [diary.id]],
        pageModules: () => [[front.id]],
      },
    }).routes,
  );

  const { tags } = api.admin;

  const names = async (scope: "images" | "articles") =>
    (await tags.list({ scope })).tags.map(({ name }) => name);

  expect(await names("images")).toEqual(["トップ", "写真", "手記"]);
  expect(await names("articles")).toEqual(["トップ", "手記", "写真"]);
  expect((await loadTagUsage(api)).map(({ usage }) => usage)).toEqual([
    { images: 0, articles: 0, pageModules: 1 },
    { images: 0, articles: 2, pageModules: 0 },
    { images: 1, articles: 0, pageModules: 0 },
  ]);

  for (const work of [
    tags.unpin({ id: front.id }),
    ...[photo, diary, front].map(({ id }) => tags.delete({ id })),
  ]) {
    expect((await safe(work)).error).toMatchObject({ code: "TAG_IN_USE" });
  }
});
