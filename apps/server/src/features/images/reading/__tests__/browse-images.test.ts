import { describe, expect, test } from "bun:test";

import type { ContractInputs } from "@analemma/contract";

import { imageTagAssignment } from "@/db/schema/image-tags";
import {
  catchErrorCode,
  createTestClient,
  signInAsAdmin,
  insertImages,
  openTestDatabase,
  type TestClient,
} from "@/test-client";

const seedLibrary = async (server: TestClient) => {
  const { tags } = server.client.admin;
  const coast = await tags.create({ name: "海" });
  const winter = await tags.create({ name: "冬" });

  const ids = await insertImages(server, [
    { takenAt: "2025-05-01 09:00:00" },
    {
      takenAt: "2025-05-03 09:00:00",
      status: "processing",
      publishedAt: null,
    },
    {
      takenAt: "2025-05-02 09:00:00",
      status: "unreadable",
      publishedAt: null,
    },
    {
      takenAt: "2025-05-02 09:00:00",
      status: "interrupted",
      publishedAt: null,
    },
    { takenAt: null, status: "unpublished", publishedAt: null },
  ]);

  await using connection = openTestDatabase(server);

  const [
    oldest = "",
    newest = "",
    sameOlder = "",
    sameNewer = "",
    noDate = "",
  ] = ids;

  await connection.db.insert(imageTagAssignment).values([
    { imageId: oldest, tagId: coast.id },
    { imageId: oldest, tagId: winter.id },
    { imageId: newest, tagId: winter.id },
    { imageId: sameOlder, tagId: coast.id },
    { imageId: sameNewer, tagId: coast.id },
  ]);

  return {
    coast: coast.id,
    winter: winter.id,
    oldest,
    newest,
    sameOlder,
    sameNewer,
    noDate,
  };
};

// ----------------------------------------
// 一覧と枚数
// ----------------------------------------

describe("画像一覧の状態の絞り込み", () => {
  test("状態だけで絞り込むと、タグの有無を問わず変換中と非公開の画像を一覧と前後移動でたどれること", async () => {
    await using server = await createTestClient();
    await signInAsAdmin(server);
    const { images } = server.client.admin;
    const { noDate, newest } = await seedLibrary(server);

    const filter: ContractInputs["admin"]["images"]["counts"] = {
      statuses: ["processing", "unpublished"],
    };

    expect((await images.list(filter)).images.map(({ id }) => id)).toEqual([
      noDate,
      newest,
    ]);
    expect(await images.browseNeighbors({ ...filter, id: noDate })).toEqual({
      previous: null,
      next: newest,
    });
    expect(await images.counts(filter)).toMatchObject({ any: 2, all: 2 });
  });

  test("タグと状態で絞り込み、失敗の理由を問わず変換できなかった画像をページに分けて返すこと", async () => {
    await using server = await createTestClient();
    await signInAsAdmin(server);
    const { images } = server.client.admin;
    const { coast, sameOlder, sameNewer } = await seedLibrary(server);

    const input: ContractInputs["admin"]["images"]["list"] = {
      tags: [coast],
      statuses: ["failed", "processing"],
      order: "taken",
      limit: 1,
    };

    const first = await images.list(input);
    expect(first.images.map(({ id }) => id)).toEqual([sameNewer]);

    const second = await images.list({
      ...input,
      cursor: first.nextCursor ?? "",
    });

    expect(second.images.map(({ id }) => id)).toEqual([sameOlder]);
    expect(second.nextCursor).toBeNull();
  });

  test("状態の配列が空なら一覧も枚数も前後の画像も省略時と同じになること", async () => {
    await using server = await createTestClient();
    await signInAsAdmin(server);
    const { images } = server.client.admin;
    const { sameOlder: id } = await seedLibrary(server);

    expect(await images.list({ statuses: [] })).toEqual(await images.list({}));
    expect(await images.counts({ statuses: [] })).toEqual(
      await images.counts({}),
    );
    expect(await images.browseNeighbors({ id, statuses: [] })).toEqual(
      await images.browseNeighbors({ id }),
    );
  });
});

describe("画像一覧の枚数", () => {
  test("選んだ状態で一致条件ごとの枚数だけを絞り込み、タグに合う全状態の内訳を返すこと", async () => {
    await using server = await createTestClient();
    await signInAsAdmin(server);
    const { images } = server.client.admin;
    const { coast, winter } = await seedLibrary(server);
    const tags = [coast, winter];

    const byTag = [
      { tagId: coast, count: 3 },
      { tagId: winter, count: 2 },
    ];

    expect(await images.counts({ tags, statuses: ["failed"] })).toEqual({
      total: 5,
      untagged: 1,
      any: 2,
      all: 0,
      byStatus: [
        { status: "published", count: 1 },
        { status: "processing", count: 1 },
        { status: "failed", count: 2 },
      ],
      byTag,
    });
    expect(
      await images.counts({
        tags,
        match: "all",
        statuses: ["published", "failed"],
      }),
    ).toEqual({
      total: 5,
      untagged: 1,
      any: 3,
      all: 1,
      byStatus: [{ status: "published", count: 1 }],
      byTag,
    });
  });

  test("公開中に限ると、非公開・変換中・変換失敗の画像が、一覧・前後移動・総枚数・タグ無し・状態ごとの枚数・タグごとの枚数のすべてから外れること", async () => {
    await using server = await createTestClient();
    await signInAsAdmin(server);
    const { images } = server.client.admin;
    const { oldest, coast, winter } = await seedLibrary(server);
    const scope = { publishedOnly: true };

    const listed = (await images.list(scope)).images.map(({ id }) => id);

    expect(listed).toEqual([oldest]);
    expect(
      (await images.list({ ...scope, statuses: ["unpublished"] })).images,
    ).toEqual([]);
    expect(
      await images.browseNeighbors({ ...scope, order: "taken", id: oldest }),
    ).toEqual({ previous: null, next: null });
    expect(await images.counts(scope)).toEqual({
      total: 1,
      untagged: 0,
      any: 1,
      all: 1,
      byStatus: [{ status: "published", count: 1 }],
      byTag: [
        { tagId: coast, count: 1 },
        { tagId: winter, count: 1 },
      ],
    });
  });

  test("ページの外も数え、変換失敗をまとめ、該当する画像がある状態だけを返すこと", async () => {
    await using server = await createTestClient();
    await signInAsAdmin(server);
    const { images } = server.client.admin;
    expect(await images.counts({})).toEqual({
      total: 0,
      untagged: 0,
      any: 0,
      all: 0,
      byStatus: [],
      byTag: [],
    });
    const { coast, winter } = await seedLibrary(server);

    const byTag = [
      { tagId: coast, count: 3 },
      { tagId: winter, count: 2 },
    ];

    expect(
      (await images.list({ tags: [coast, winter], limit: 1 })).images,
    ).toHaveLength(1);
    expect(await images.counts({ tags: [coast, winter] })).toEqual({
      total: 5,
      untagged: 1,
      any: 4,
      all: 1,
      byStatus: [
        { status: "published", count: 1 },
        { status: "processing", count: 1 },
        { status: "failed", count: 2 },
      ],
      byTag,
    });
    expect(
      await images.counts({ tags: [coast, winter], match: "all" }),
    ).toEqual({
      total: 5,
      untagged: 1,
      any: 4,
      all: 1,
      byStatus: [{ status: "published", count: 1 }],
      byTag,
    });
    expect(await images.counts({ tags: "untagged" })).toEqual({
      total: 5,
      untagged: 1,
      any: 1,
      all: 1,
      byStatus: [{ status: "unpublished", count: 1 }],
      byTag,
    });
  });
});

// ----------------------------------------
// ビューアの前後移動
// ----------------------------------------

describe("絞り込み後の前後の画像", () => {
  test("タグと状態で絞り込んだ一覧の順に移動し、状態が条件から外れた画像では前後を空にすること", async () => {
    await using server = await createTestClient();
    await signInAsAdmin(server);
    const { images } = server.client.admin;

    const { coast, winter, oldest, newest, sameOlder, sameNewer } =
      await seedLibrary(server);

    const filter: ContractInputs["admin"]["images"]["counts"] = {
      tags: [coast, winter],
      statuses: ["published", "failed", "unpublished"],
    };

    expect((await images.list(filter)).images.map(({ id }) => id)).toEqual([
      sameNewer,
      sameOlder,
      oldest,
    ]);
    expect(await images.browseNeighbors({ ...filter, id: sameNewer })).toEqual({
      previous: null,
      next: sameOlder,
    });
    expect(await images.browseNeighbors({ ...filter, id: sameOlder })).toEqual({
      previous: sameNewer,
      next: oldest,
    });
    expect(await images.browseNeighbors({ ...filter, id: oldest })).toEqual({
      previous: sameOlder,
      next: null,
    });
    expect(await images.browseNeighbors({ ...filter, id: newest })).toEqual({
      previous: null,
      next: null,
    });
  });

  test("同じ撮影日時や撮影日時無しの画像でも、一覧と同じ条件で、読み込んだページを越えて移動できること", async () => {
    await using server = await createTestClient();
    await signInAsAdmin(server);
    const { images } = server.client.admin;

    const { coast, winter, oldest, newest, sameOlder, sameNewer, noDate } =
      await seedLibrary(server);

    expect(
      (await images.list({ order: "taken", limit: 1 })).images.map(
        (row) => row.id,
      ),
    ).toEqual([newest]);
    expect(
      await images.browseNeighbors({ id: sameOlder, order: "taken" }),
    ).toEqual({
      previous: sameNewer,
      next: oldest,
    });
    expect(
      await images.browseNeighbors({ id: oldest, order: "taken" }),
    ).toEqual({
      previous: sameOlder,
      next: noDate,
    });
    expect(
      await images.browseNeighbors({ id: noDate, order: "taken" }),
    ).toEqual({
      previous: oldest,
      next: null,
    });
    expect(
      await images.browseNeighbors({
        id: sameOlder,
        order: "taken",
        tags: [coast],
      }),
    ).toEqual({ previous: sameNewer, next: oldest });
    expect(
      await images.browseNeighbors({
        id: oldest,
        tags: [coast, winter],
        match: "all",
      }),
    ).toEqual({ previous: null, next: null });
    expect(
      await images.browseNeighbors({ id: sameOlder, tags: [coast] }),
    ).toEqual({
      previous: sameNewer,
      next: oldest,
    });
    expect(
      await images.browseNeighbors({ id: noDate, tags: "untagged" }),
    ).toEqual({ previous: null, next: null });
  });

  test("撮影日時無しの画像が複数あるとき、撮影日時順で ID 降順のまま前後移動できること", async () => {
    await using server = await createTestClient();
    await signInAsAdmin(server);
    const { images } = server.client.admin;

    const [dated = "", noDateOld = "", noDateNew = ""] = await insertImages(
      server,
      [
        { takenAt: "2025-05-01 09:00:00" },
        { takenAt: null },
        { takenAt: null },
      ],
    );

    expect(
      await images.browseNeighbors({ id: noDateNew, order: "taken" }),
    ).toEqual({
      previous: dated,
      next: noDateOld,
    });
    expect(
      await images.browseNeighbors({ id: noDateOld, order: "taken" }),
    ).toEqual({
      previous: noDateNew,
      next: null,
    });
  });

  test("一覧の条件から外れた画像では前後を空にし、削除された画像は NOT_FOUND にすること", async () => {
    await using server = await createTestClient();
    await signInAsAdmin(server);
    const { images } = server.client.admin;
    const { coast, newest } = await seedLibrary(server);
    expect(await images.browseNeighbors({ id: newest, tags: [coast] })).toEqual(
      {
        previous: null,
        next: null,
      },
    );
    await images.delete({ id: newest });
    expect(await catchErrorCode(images.browseNeighbors({ id: newest }))).toBe(
      "NOT_FOUND",
    );
  });
});
