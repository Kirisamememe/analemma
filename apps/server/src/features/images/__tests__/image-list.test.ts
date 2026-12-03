import { describe, expect, test } from "bun:test";

import type { ContractOutputs } from "@analemma/contract";

import { imageTagAssignment } from "@/db/schema/image-tags";
import {
  catchErrorCode,
  createTestClient,
  insertImages,
  openTestDatabase,
  signInAsAdmin,
} from "@/test-client";

type Page = ContractOutputs["admin"]["images"]["list"];
const ids = (page: Page) => page.images.map(({ id }) => id);

describe("画像一覧の絞り込みと並び順", () => {
  test("複数のタグのいずれか、すべて、タグ無しで全ページの画像を絞り込めること", async () => {
    await using server = await createTestClient();
    await signInAsAdmin(server);

    const [none = "", mountain = "", evening = "", both = ""] =
      await insertImages(server, [
        { title: "タグ無し" },
        { title: "山" },
        { title: "夕方" },
        { title: "夕方の山" },
      ]);

    await using connection = openTestDatabase(server);

    const { create } = server.client.admin.tags;
    const peak = await create({ name: "山" });
    const dusk = await create({ name: "夕方" });

    await connection.db.insert(imageTagAssignment).values([
      { imageId: mountain, tagId: peak.id },
      { imageId: evening, tagId: dusk.id },
      { imageId: both, tagId: peak.id },
      { imageId: both, tagId: dusk.id },
    ]);

    const list = server.client.admin.images.list;
    const tags = [peak.id, dusk.id];

    const first = await list({ tags, limit: 1 });
    expect(ids(first)).toEqual([both]);
    expect(ids(await list({ tags, cursor: first.nextCursor ?? "" }))).toEqual([
      evening,
      mountain,
    ]);
    expect(ids(await list({ tags, match: "all" }))).toEqual([both]);
    expect(
      ids(await list({ tags: [peak.id, peak.id.toUpperCase()], match: "all" })),
    ).toEqual([both, mountain]);
    expect(ids(await list({ tags: "untagged" }))).toEqual([none]);
    expect(ids(await list({ tags: [], match: "all" }))).toEqual([
      both,
      evening,
      mountain,
      none,
    ]);
  });

  test("撮影日時順は現地の日時降順と同値内の ID 降順で並び、撮影日時の有無をまたぐページ送りと cursor 削除後の続きを読めること", async () => {
    await using server = await createTestClient();
    await signInAsAdmin(server);

    const [
      noDateOld = "",
      sameOlder = "",
      sameNewer = "",
      withFraction = "",
      differentOffset = "",
      noDateNew = "",
    ] = await insertImages(server, [
      { takenAt: null },
      { takenAt: "2025-05-01 10:00:00", takenAtOffsetMinutes: 540 },
      { takenAt: "2025-05-01 10:00:00", takenAtOffsetMinutes: -300 },
      { takenAt: "2025-05-01 10:00:00.25", takenAtOffsetMinutes: 0 },
      { takenAt: "2025-05-01 12:00:00", takenAtOffsetMinutes: -480 },
      { takenAt: null },
    ]);

    const { list, delete: remove } = server.client.admin.images;
    const first = await list({ order: "taken", limit: 1 });
    expect(ids(first)).toEqual([differentOffset]);

    await remove({ id: differentOffset });

    const second = await list({
      order: "taken",
      cursor: first.nextCursor ?? "",
      limit: 2,
    });

    expect(ids(second)).toEqual([withFraction, sameNewer]);

    const third = await list({
      order: "taken",
      cursor: second.nextCursor ?? "",
      limit: 1,
    });

    expect(ids(third)).toEqual([sameOlder]);

    const acrossNull = await list({
      order: "taken",
      cursor: third.nextCursor ?? "",
      limit: 1,
    });

    expect(ids(acrossNull)).toEqual([noDateNew]);

    const last = await list({
      order: "taken",
      cursor: acrossNull.nextCursor ?? "",
    });

    expect(ids(last)).toEqual([noDateOld]);
    expect(last.nextCursor).toBeNull();
  });

  test("並び順に合わない cursor と不正なタグの ID は BAD_REQUEST で断ること", async () => {
    await using server = await createTestClient();
    await signInAsAdmin(server);
    const id = crypto.randomUUID();
    const list = server.client.admin.images.list;

    expect(await catchErrorCode(list({ order: "taken", cursor: id }))).toBe(
      "BAD_REQUEST",
    );
    expect(
      await catchErrorCode(list({ cursor: `${id}:2025-05-01T10:00:00` })),
    ).toBe("BAD_REQUEST");
    expect(
      await catchErrorCode(
        list({ order: "uploaded", cursor: `${id}:2025-05-01T10:00:00` }),
      ),
    ).toBe("BAD_REQUEST");
    expect(
      await catchErrorCode(
        list({ order: "taken", cursor: "a:2025-05-01T10:00:00" }),
      ),
    ).toBe("BAD_REQUEST");
    expect(
      await catchErrorCode(
        list({ order: "taken", cursor: `${id}:not-a-date` }),
      ),
    ).toBe("BAD_REQUEST");
    expect(
      await catchErrorCode(
        list({ order: "taken", cursor: `${id}:0000-01-01T00:00:00` }),
      ),
    ).toBe("BAD_REQUEST");
    expect(
      await catchErrorCode(
        list({ order: "taken", cursor: `${id}:2025-05-01T10:00:00Z` }),
      ),
    ).toBe("BAD_REQUEST");
    expect(
      await catchErrorCode(
        list({ order: "taken", cursor: `${id}:2025-05-01T10:00:00+09:00` }),
      ),
    ).toBe("BAD_REQUEST");
    expect(await catchErrorCode(list({ tags: ["夕日"] }))).toBe("BAD_REQUEST");
  });
});
