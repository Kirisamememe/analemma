import { describe, expect, test } from "bun:test";

import { image } from "@/db/schema/image";
import { openDatabase } from "@/platform/database";
import { toTestDatabaseTarget } from "@/platform/test-database/to-test-database-target";
import {
  catchErrorCode,
  createTestClient,
  signInAsAdmin,
  SUCCEEDED,
  TEST_NOW,
  type TestClient,
} from "@/test-client";

const addImage = async (server: TestClient, takenAt?: string) => {
  await using connection = openDatabase({
    target: toTestDatabaseTarget(server.databaseName),
    logger: { write: () => undefined },
  });
  const id = crypto.randomUUID();
  await connection.db.insert(image).values({
    id,
    takenAt: takenAt ?? null,
    status: "published",
    publishedAt: TEST_NOW,
    createdAt: TEST_NOW,
    updatedAt: TEST_NOW,
  });

  return id;
};

describe("画像のタグ", () => {
  test("一覧・取得・書き換え・公開の切り替えで、付けた順によらず、タグの一覧と同じ順のタグを返すこと", async () => {
    await using server = await createTestClient();
    await signInAsAdmin(server);
    const { images, tags } = server.client.admin;
    const id = await addImage(server, "2025-05-02 10:00:00");
    const other = await addImage(server, "2025-05-01 10:00:00");
    const first = await tags.create({ name: "旅行" });
    const second = await tags.create({ name: "雨" });
    await images.addTag({ id, tagId: second.id });
    await images.addTag({ id, tagId: first.id });
    const expected = [first, second];

    expect((await images.get({ id })).tags).toEqual(expected);
    const { images: page } = await images.list({});
    expect(page.find((row) => row.id === id)?.tags).toEqual(expected);
    expect(page.find((row) => row.id === other)?.tags).toEqual([]);
    expect(
      (await images.update({ id, title: "旅2", description: null, alt: null }))
        .tags,
    ).toEqual(expected);
    expect((await images.unpublish({ id })).tags).toEqual(expected);
    expect((await images.publish({ id })).tags).toEqual(expected);
    expect(
      await server.internal().public.images.get({ id }),
    ).not.toHaveProperty("tags");

    const renamed = await tags.rename({ id: second.id, name: "雨の日" });
    await images.update({
      id: other,
      title: "旅10",
      description: null,
      alt: null,
    });
    await images.addTag({ id: other, tagId: renamed.id });
    const selected = [renamed.id];
    const filter = { tags: selected, order: "taken" } as const;

    expect(await images.list(filter)).toMatchObject({
      images: [
        { id, tags: [renamed, first] },
        { id: other, tags: [renamed] },
      ],
      nextCursor: null,
    });
    expect((await images.counts({ tags: selected })).any).toBe(2);
    expect(await images.browseNeighbors({ id, ...filter })).toEqual({
      previous: null,
      next: other,
    });

    await images.removeTag({ id, tagId: renamed.id });
    expect(await images.list(filter)).toMatchObject({
      images: [{ id: other, tags: [renamed] }],
    });
    expect((await images.get({ id })).tags).toEqual([first]);
    expect((await images.counts({ tags: selected })).any).toBe(1);
    expect(await images.browseNeighbors({ id, ...filter })).toEqual({
      previous: null,
      next: null,
    });
  });

  test("同じタグを同時に付けても1つだけ残り、続けて外してもほかの画像のタグを保つこと", async () => {
    await using server = await createTestClient();
    await signInAsAdmin(server);
    const { images, tags } = server.client.admin;
    const id = await addImage(server);
    const other = await addImage(server);
    const tag = await tags.create({ name: "旅行" });
    const selection = { id, tagId: tag.id };

    await Promise.all([images.addTag(selection), images.addTag(selection)]);
    await images.addTag({ id: other, tagId: tag.id });
    expect((await images.get({ id })).tags).toEqual([tag]);
    await Promise.all([
      images.removeTag(selection),
      images.removeTag(selection),
    ]);
    expect((await images.get({ id })).tags).toEqual([]);
    expect((await images.get({ id: other })).tags).toEqual([tag]);

    await images.delete({ id: other });
    await tags.delete({ id: tag.id });
  });

  test("画像かタグが無ければ、付けるときも外すときも NOT_FOUND で断ること", async () => {
    await using server = await createTestClient();
    await signInAsAdmin(server);
    const { images, tags } = server.client.admin;
    const id = await addImage(server);
    const tag = await tags.create({ name: "旅行" });
    const missing = crypto.randomUUID();

    for (const change of [images.addTag, images.removeTag]) {
      expect(await catchErrorCode(change({ id, tagId: missing }))).toBe(
        "NOT_FOUND",
      );
      expect(await catchErrorCode(change({ id: missing, tagId: tag.id }))).toBe(
        "NOT_FOUND",
      );
    }
  });

  test("未使用のタグの削除と付与が重なると、一方だけが成功し、付与が成功したタグは画像に残ること", async () => {
    await using server = await createTestClient();
    await signInAsAdmin(server);
    const { images, tags } = server.client.admin;
    const id = await addImage(server);
    const tag = await tags.create({ name: "旅行" });

    const [added, removed] = await Promise.all([
      catchErrorCode(images.addTag({ id, tagId: tag.id })),
      catchErrorCode(tags.delete({ id: tag.id })),
    ]);

    const surviving = (await images.get({ id })).tags;

    if (added === SUCCEEDED) {
      expect(removed).toBe("TAG_IN_USE");
      expect(surviving).toEqual([tag]);
    } else {
      expect(added).toBe("NOT_FOUND");
      expect(removed).toBe(SUCCEEDED);
      expect(surviving).toEqual([]);
    }
  });
});
