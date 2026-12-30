import { expect, test } from "bun:test";

import { deliveryImage } from "@/db/schema/delivery-image";
import { image } from "@/db/schema/image";
import { imageTagAssignment } from "@/db/schema/image-tags";
import { openDatabase } from "@/platform/database";
import { toTestDatabaseTarget } from "@/platform/test-database/to-test-database-target";
import {
  catchErrorCode,
  createTestClient,
  signInAsAdmin,
  TEST_NOW,
} from "@/test-client";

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
