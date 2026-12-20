import { expect, test } from "bun:test";

import {
  catchErrorCode,
  createTestClient,
  insertImages,
  signInAsAdmin,
} from "@/test-client";

const missing = "019b0000-0000-7000-8000-000000000000";

test("タグ名の前後の空白を除いて重複を断り、大小文字は区別すること", async () => {
  await using server = await createTestClient();
  const api = server.client.admin.tags;
  expect(await catchErrorCode(api.list())).toBe("UNAUTHORIZED");
  await signInAsAdmin(server);
  const first = await api.create({ name: "　Sea " });
  const second = await api.create({ name: "sea" });
  expect(first.name).toBe("Sea");
  expect(await catchErrorCode(api.create({ name: " Sea" }))).toBe("NAME_TAKEN");
  expect(await catchErrorCode(api.rename({ ...second, name: "Sea " }))).toBe(
    "NAME_TAKEN",
  );
  expect(await api.rename({ ...first, name: "海　" })).toEqual({
    ...first,
    name: "海",
  });
  expect(await api.rename({ ...first, name: "海" })).toEqual({
    ...first,
    name: "海",
  });

  const maxLength = await api.create({ name: "山".repeat(16) });
  expect(maxLength.name).toBe("山".repeat(16));
  expect(
    await api.rename({ ...maxLength, name: ` ${"川".repeat(16)} ` }),
  ).toEqual({
    ...maxLength,
    name: "川".repeat(16),
  });

  for (const name of [" ", "山\n海", "山".repeat(17)]) {
    expect(await catchErrorCode(api.create({ name }))).toBe("BAD_REQUEST");
  }

  expect(await catchErrorCode(api.rename({ id: missing, name: "海" }))).toBe(
    "NOT_FOUND",
  );
});

test("作ったタグは普通のタグになり、画像の件数の多い順、同じ件数なら作った順に並ぶこと", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);
  const { images, tags } = server.client.admin;
  const sea = await tags.create({ name: "海" });
  const sky = await tags.create({ name: "空" });
  const moon = await tags.create({ name: "月" });
  const star = await tags.create({ name: "星" });
  const [x = "", y = "", z = ""] = await insertImages(server, [{}, {}, {}]);
  await images.addTag({ id: x, tagId: star.id });
  await images.addTag({ id: x, tagId: moon.id });
  await images.addTag({ id: y, tagId: moon.id });
  await images.addTag({ id: z, tagId: sky.id });

  const unpinned = { pinned: false, thumbnailUrls: [] };

  expect((await tags.list()).tags).toEqual([
    { ...moon, ...unpinned, imageCount: 2 },
    { ...sky, ...unpinned, imageCount: 1 },
    { ...star, ...unpinned, imageCount: 1 },
    { ...sea, ...unpinned, imageCount: 0 },
  ]);
  await tags.delete({ id: sea.id });
  expect((await tags.list()).tags.map(({ id }) => id)).toEqual([
    moon.id,
    sky.id,
    star.id,
  ]);
  expect(await catchErrorCode(tags.delete({ id: sea.id }))).toBe("NOT_FOUND");
});
