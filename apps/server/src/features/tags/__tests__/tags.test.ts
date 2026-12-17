import { expect, test } from "bun:test";

import type { ContractInputs } from "@analemma/contract";

import { deliveryImage } from "@/db/schema/delivery-image";
import { image } from "@/db/schema/image";
import { imageTagAssignment } from "@/db/schema/image-tags";
import { openDatabase } from "@/platform/database";
import { toTestDatabaseTarget } from "@/platform/test-database/to-test-database-target";
import {
  catchErrorCode,
  createTestClient,
  insertImages,
  signInAsAdmin,
  TEST_NOW,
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

test("非公開を除くと、使用枚数と並びを残りの画像で決めること", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);
  const { images, tags } = server.client.admin;
  const sea = await tags.create({ name: "海" });
  const sky = await tags.create({ name: "空" });
  const hidden = { status: "unpublished", publishedAt: null } as const;

  const [x = "", y = "", z = ""] = await insertImages(server, [
    hidden,
    hidden,
    {},
  ]);

  await images.addTag({ id: x, tagId: sea.id });
  await images.addTag({ id: y, tagId: sea.id });
  await images.addTag({ id: z, tagId: sky.id });

  const counted = async (scope?: ContractInputs["admin"]["tags"]["list"]) =>
    (await tags.list(scope)).tags.map(({ name, imageCount }) => [
      name,
      imageCount,
    ]);

  expect(await counted()).toEqual([
    ["海", 2],
    ["空", 1],
  ]);
  expect(await counted({ excludesUnpublished: true })).toEqual([
    ["空", 1],
    ["海", 0],
  ]);
});

test("タグの使用枚数には変換中の画像も含め、サムネイルは変換済みの新しい2枚から最小幅を返すこと", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);
  const api = server.client.admin.tags;
  const tag = await api.create({ name: "朝" });
  const other = await api.create({ name: "夏" });
  await using connection = openDatabase({
    target: toTestDatabaseTarget(server.databaseName),
    logger: { write: () => undefined },
  });

  const ids = Array.from({ length: 4 }, () => crypto.randomUUID()).toSorted();
  const [first = "", second = "", third = "", pending = ""] = ids;
  await connection.db.insert(image).values([
    ...[first, second, third].map((id) => ({
      id,
      createdAt: TEST_NOW,
      updatedAt: TEST_NOW,
      status: "unpublished" as const,
    })),
    {
      id: pending,
      createdAt: TEST_NOW,
      updatedAt: TEST_NOW,
      status: "processing",
    },
  ]);
  await connection.db.insert(deliveryImage).values(
    [first, second, third].flatMap((id) =>
      [640, 1280].map((width) => ({
        imageId: id,
        width,
        height: width,
        fileKey: `${id}-${width}.avif`,
      })),
    ),
  );
  await connection.db
    .insert(imageTagAssignment)
    .values([
      ...ids.map((id) => ({ tagId: tag.id, imageId: id })),
      { tagId: other.id, imageId: first },
    ]);
  expect((await api.list()).tags).toEqual([
    {
      ...tag,
      pinned: false,
      imageCount: 4,
      thumbnailUrls: [`/media/${third}/640.avif`, `/media/${second}/640.avif`],
    },
    {
      ...other,
      pinned: false,
      imageCount: 1,
      thumbnailUrls: [`/media/${first}/640.avif`],
    },
  ]);
  expect(await catchErrorCode(api.delete({ id: tag.id }))).toBe("TAG_IN_USE");
  await server.client.admin.images.delete({ id: first });
  expect((await api.list()).tags.map(({ imageCount }) => imageCount)).toEqual([
    3, 0,
  ]);
  await api.delete({ id: other.id });
});
