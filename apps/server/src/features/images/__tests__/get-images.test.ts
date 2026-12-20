import { describe, expect, test } from "bun:test";

import { IMAGE_BATCH_MAX } from "@analemma/contract";

import { deliveryImage } from "@/db/schema/delivery-image";
import {
  catchErrorCode,
  createTestClient,
  insertImages,
  openTestDatabase,
  signInAsAdmin,
} from "@/test-client";

const MISSING_ID = "019b0000-0000-7000-8000-000000000000";

describe("ID での画像の取得", () => {
  test("公開していない画像も含めて、渡した ID の順に返し、無い画像と重なった ID を除くこと", async () => {
    await using server = await createTestClient();

    await signInAsAdmin(server);

    const [first = "", second = "", third = ""] = await insertImages(server, [
      { title: "1" },
      { title: "2", status: "unpublished", publishedAt: null },
      { title: "3" },
    ]);

    await using connection = openTestDatabase(server);

    await connection.db.insert(deliveryImage).values([
      {
        imageId: second,
        width: 640,
        height: 480,
        fileKey: "second-640.avif",
      },
    ]);

    const { images } = await server.client.admin.images.getMany({
      ids: [third, MISSING_ID, second.toUpperCase(), third],
    });

    expect(images.map(({ title, status }) => ({ title, status }))).toEqual([
      { title: "3", status: "published" },
      { title: "2", status: "unpublished" },
    ]);
    expect(images[1]).toEqual(
      await server.client.admin.images.get({ id: second }),
    );
    expect(images.map(({ id }) => id)).not.toContain(first);
    expect(await server.client.admin.images.getMany({ ids: [] })).toEqual({
      images: [],
    });
  });

  test("1回に引ける枚数を超える ID を断ること", async () => {
    await using server = await createTestClient();

    await signInAsAdmin(server);

    const ids = Array.from(
      { length: IMAGE_BATCH_MAX + 1 },
      (_, index) =>
        `019b0000-0000-7000-8000-${String(index).padStart(12, "0")}`,
    );

    expect(
      await catchErrorCode(server.client.admin.images.getMany({ ids })),
    ).toBe("BAD_REQUEST");
  });
});
