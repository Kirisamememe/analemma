import { describe, expect, test } from "bun:test";

import type { KindDefinitionInput } from "@analemma/contract";

import {
  type TestClient,
  catchErrorCode,
  createTestClient,
  prepareTestKinds,
} from "@/test-client";

const home: KindDefinitionInput = {
  name: "home",
  label: "ホーム",
  fields: [
    { type: "text", key: "note", label: "メモ", optional: true },
    {
      type: "group",
      key: "recent",
      label: "最近",
      optional: true,
      fields: [{ type: "articleCollection", key: "articles", label: "手記" }],
    },
  ],
};

/** 固定タグを、公開していないページモジュールの条件に使う。 */
const useTagInPage = async (server: TestClient) => {
  const { admin } = server.client;
  const { id: tagId } = await admin.tags.create({ name: "手記" });
  await admin.tags.pin({ id: tagId });

  const page = await admin.pageModules.create({
    kind: "home",
    slug: "home",
    title: "ホーム",
    content: { recent: { articles: tagId.toUpperCase() } },
  });

  return { tagId, page };
};

const listPinned = async ({ client: { admin } }: TestClient) =>
  (await admin.tags.list({ scope: "articles" })).tags.flatMap(
    ({ id, pinned }) => (pinned ? [id] : []),
  );

describe("記事コレクションの条件に使っているタグ", () => {
  test("非公開のページモジュールだけが使っていても、固定を外す操作と削除する操作を断り、条件から外せば受け付けること", async () => {
    await using server = await createTestClient();
    await prepareTestKinds(server, [home]);
    const { tags, pageModules } = server.client.admin;
    const { tagId, page } = await useTagInPage(server);

    expect(await catchErrorCode(tags.unpin({ id: tagId }))).toBe("TAG_IN_USE");
    expect(await catchErrorCode(tags.delete({ id: tagId }))).toBe("TAG_IN_USE");
    expect(await catchErrorCode(tags.unpin({ id: tagId.toUpperCase() }))).toBe(
      "TAG_IN_USE",
    );
    expect(await catchErrorCode(tags.delete({ id: tagId.toUpperCase() }))).toBe(
      "TAG_IN_USE",
    );
    expect(await listPinned(server)).toEqual([tagId]);

    await pageModules.update({
      id: page.id,
      slug: page.slug,
      title: page.title,
      content: { note: tagId },
    });
    await tags.unpin({ id: tagId });
    expect(await listPinned(server)).toEqual([]);
    await tags.delete({ id: tagId });
    expect((await tags.list({ scope: "all" })).tags).toEqual([]);
  });

  test("種類の定義からフィールドを削除した後は、中身に残る条件では断らないこと", async () => {
    await using server = await createTestClient();
    const token = await prepareTestKinds(server, [home]);
    const { tagId } = await useTagInPage(server);

    await server.internal(token).deploy.kinds.push({
      kinds: [{ ...home, fields: home.fields.slice(0, 1) }],
    });
    await server.client.admin.tags.unpin({ id: tagId });

    expect(await listPinned(server)).toEqual([]);
  });

  test("固定していないタグが条件に残っていても、固定を外す操作は何も変えずに成功し、削除する操作は断ること", async () => {
    await using server = await createTestClient();
    const token = await prepareTestKinds(server, [home]);
    const { tags } = server.client.admin;
    const { tagId } = await useTagInPage(server);
    const deploy = server.internal(token).deploy.kinds;

    await deploy.push({
      kinds: [{ ...home, fields: home.fields.slice(0, 1) }],
    });
    await tags.unpin({ id: tagId });
    await deploy.push({ kinds: [home] });
    await tags.unpin({ id: tagId });

    expect(await catchErrorCode(tags.delete({ id: tagId }))).toBe("TAG_IN_USE");
  });
});
