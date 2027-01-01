import { expect, test } from "bun:test";

import {
  catchErrorCode,
  createTestClient,
  insertImages,
  signInAsAdmin,
  SUCCEEDED,
  type TestClient,
} from "@/test-client";

const missing = "019b0000-0000-7000-8000-000000000000";

const pinnedIds = async (server: TestClient) =>
  (await server.client.admin.tags.list({ scope: "images" })).tags.flatMap(
    ({ id, pinned }) => (pinned ? [id] : []),
  );

test("固定タグは固定した順に普通のタグより前に出て、画像に付いたタグも同じ順に並ぶこと", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);
  const { images, tags } = server.client.admin;
  const sea = await tags.create({ name: "海" });
  const sky = await tags.create({ name: "空" });
  const moon = await tags.create({ name: "月" });
  const [x = "", y = ""] = await insertImages(server, [{}, {}]);

  await images.addTag({ id: x, tagId: sea.id });
  await images.addTag({ id: x, tagId: sky.id });
  await images.addTag({ id: x, tagId: moon.id });
  await images.addTag({ id: y, tagId: moon.id });

  const tagsOf = async () => ({
    list: (await tags.list({ scope: "images" })).tags.map(
      ({ name, pinned }) => ({
        name,
        pinned,
      }),
    ),
    image: (await images.get({ id: x })).tags.map(({ name }) => name),
  });

  expect(await tagsOf()).toEqual({
    list: [
      { name: "月", pinned: false },
      { name: "海", pinned: false },
      { name: "空", pinned: false },
    ],
    image: ["月", "海", "空"],
  });
  await tags.pin({ id: sky.id });
  await tags.pin({ id: sea.id });
  expect(await tagsOf()).toEqual({
    list: [
      { name: "空", pinned: true },
      { name: "海", pinned: true },
      { name: "月", pinned: false },
    ],
    image: ["空", "海", "月"],
  });
  await tags.reorderPinned({ tagIds: [sea.id, sky.id.toUpperCase()] });
  expect((await tagsOf()).image).toEqual(["海", "空", "月"]);
  await tags.unpin({ id: sea.id });
  expect(await tagsOf()).toEqual({
    list: [
      { name: "空", pinned: true },
      { name: "月", pinned: false },
      { name: "海", pinned: false },
    ],
    image: ["空", "月", "海"],
  });
  expect(
    (await images.list({})).images.find(({ id }) => id === x)?.tags,
  ).toEqual([sky, moon, sea]);
});

test("固定・解除は何度呼んでも同じ結果になり、タグが無ければ NOT_FOUND で断ること", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);
  const { tags } = server.client.admin;
  const first = await tags.create({ name: "海" });
  const second = await tags.create({ name: "空" });

  await tags.pin({ id: first.id });
  await tags.pin({ id: second.id });
  await tags.pin({ id: first.id.toUpperCase() });
  expect(await pinnedIds(server)).toEqual([first.id, second.id]);
  await tags.unpin({ id: first.id });
  await tags.unpin({ id: first.id });
  expect(await pinnedIds(server)).toEqual([second.id]);
  await tags.pin({ id: first.id });
  expect(await pinnedIds(server)).toEqual([second.id, first.id]);

  for (const change of [tags.pin, tags.unpin]) {
    expect(await catchErrorCode(change({ id: missing }))).toBe("NOT_FOUND");
  }

  await tags.delete({ id: second.id });
  expect(await pinnedIds(server)).toEqual([first.id]);
});

test("すべての固定タグを1回ずつ含む並びだけを保存し、何度保存しても同じ順になること", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);
  const { tags } = server.client.admin;
  await tags.reorderPinned({ tagIds: [] });
  const first = await tags.create({ name: "海" });
  const second = await tags.create({ name: "空" });
  const normal = await tags.create({ name: "月" });
  await tags.pin({ id: first.id });
  await tags.pin({ id: second.id });

  for (const tagIds of [
    [second.id],
    [first.id, first.id],
    [first.id, second.id, missing],
    [first.id, second.id, normal.id],
  ]) {
    expect(await catchErrorCode(tags.reorderPinned({ tagIds }))).toBe(
      "ORDER_MISMATCH",
    );
  }

  expect(await pinnedIds(server)).toEqual([first.id, second.id]);

  for (let round = 0; round < 2; round += 1) {
    await tags.reorderPinned({ tagIds: [second.id, first.id] });
    expect(
      (await tags.list({ scope: "images" })).tags.map(({ id }) => id),
    ).toEqual([second.id, first.id, normal.id]);
  }
});

test("固定が並べ直しと重なっても、新しく固定したタグは固定タグの最後に残ること", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);
  const { tags } = server.client.admin;
  const first = await tags.create({ name: "朝" });
  const second = await tags.create({ name: "夜" });
  const third = await tags.create({ name: "昼" });
  await tags.pin({ id: first.id });
  await tags.pin({ id: second.id });

  const [reordered] = await Promise.all([
    catchErrorCode(tags.reorderPinned({ tagIds: [second.id, first.id] })),
    tags.pin({ id: third.id }),
  ]);

  const ids = await pinnedIds(server);

  if (reordered === "ORDER_MISMATCH") {
    expect(ids).toEqual([first.id, second.id, third.id]);
  } else {
    expect(reordered).toBe(SUCCEEDED);
    expect(ids).toEqual([second.id, first.id, third.id]);
  }
});
