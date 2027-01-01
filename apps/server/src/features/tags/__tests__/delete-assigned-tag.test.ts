import { expect, test } from "bun:test";

import { articleTagAssignment } from "@/db/schema/article";
import { imageTagAssignment } from "@/db/schema/image-tags";
import { lockTagForAssignment } from "@/features/tags/queries/tags.query";
import {
  catchErrorCode,
  createTestClient,
  insertImages,
  openTestDatabase,
  signInAsAdmin,
} from "@/test-client";

const WAITING_FOR_ME = `select pid from pg_locks
  where not granted and pg_backend_pid() = any(pg_blocking_pids(pid))`;

test("画像か記事に付けている途中のタグを削除すると、付け終わるのを待ってから断ること", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);
  await using connection = openTestDatabase(server);
  const { articles, tags } = server.client.admin;
  const [imageId = ""] = await insertImages(server, [{}]);

  const { id: articleId } = await articles.create({
    slug: null,
    title: null,
    datetime: null,
    coverImageId: null,
    summary: null,
    body: "",
  });

  for (const [name, table, values] of [
    ["画像のタグ", imageTagAssignment, { imageId }],
    ["記事のタグ", articleTagAssignment, { articleId }],
  ] as const) {
    const { id: tagId } = await tags.create({ name });

    const deleting = await connection.db.transaction(async (tx) => {
      await lockTagForAssignment(tx, tagId);
      await tx.insert(table).values({ ...values, tagId });

      const deletion = catchErrorCode(tags.delete({ id: tagId }));

      while ((await tx.execute(WAITING_FOR_ME)).length === 0); // 削除する側が、付け終わるのを待ち始めるまで確定しない

      return { deletion };
    });

    expect(await deleting.deletion).toBe("TAG_IN_USE");
  }

  expect((await tags.list({ scope: "all" })).tags).toHaveLength(2);
});
