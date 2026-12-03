import { describe, expect, test } from "bun:test";

import { type ContractInputs, articleListStatus } from "@analemma/contract";

import { deliveryImage } from "@/db/schema/delivery-image";
import {
  TEST_NOW,
  catchErrorCode,
  createTestClient,
  insertImages,
  openTestDatabase,
  signInAsAdmin,
} from "@/test-client";

const makeClock = (initial = TEST_NOW) => {
  let current = initial;

  return {
    clock: { now: () => current },
    set: (next: Date) => {
      current = next;
    },
  };
};

const articleInput = (
  patch: Partial<ContractInputs["admin"]["articles"]["create"]> = {},
): ContractInputs["admin"]["articles"]["create"] => ({
  slug: "valid",
  title: "題",
  datetime: "2026-12-01T00:00:00.000Z",
  coverImageId: null,
  summary: null,
  body: "",
  ...patch,
});

describe("記事の一覧", () => {
  test("statuses と order で絞り込みと並び順を切り替えられ、下書きを含めないこと", async () => {
    const { clock, set } = makeClock(new Date("2026-12-01T00:00:00.000Z"));
    await using server = await createTestClient({ clock });
    await signInAsAdmin(server);
    const { articles } = server.client.admin;

    const draft = await articles.create(
      articleInput({
        slug: "draft-item",
        title: "下書き",
        datetime: "2026-12-10T00:00:00.000Z",
      }),
    );

    const neverPublished = await articles.create(
      articleInput({
        slug: "never-published",
        title: "未公開のまま非公開",
        datetime: "2026-12-05T00:00:00.000Z",
      }),
    );

    const earlyPub = await articles.create(
      articleInput({
        slug: "early-pub",
        title: "先に公開",
        datetime: "2026-12-04T00:00:00.000Z",
      }),
    );

    const tiePubOlderDt = await articles.create(
      articleInput({
        slug: "tie-older-dt",
        title: "同時公開・日時古",
        datetime: "2026-12-01T00:00:00.000Z",
      }),
    );

    const tiePubSameDtA = await articles.create(
      articleInput({
        slug: "tie-same-dt-a",
        title: "同時公開・日時同A",
        datetime: "2026-12-02T00:00:00.000Z",
      }),
    );

    const tiePubSameDtB = await articles.create(
      articleInput({
        slug: "tie-same-dt-b",
        title: "同時公開・日時同B",
        datetime: "2026-12-02T00:00:00.000Z",
      }),
    );

    await articles.unpublish({ id: neverPublished.id });

    set(new Date("2026-12-01T10:00:00.000Z"));
    await articles.publish({ id: earlyPub.id });
    await articles.unpublish({ id: earlyPub.id });

    set(new Date("2026-12-02T10:00:00.000Z"));
    await articles.publish({ id: tiePubOlderDt.id });
    await articles.publish({ id: tiePubSameDtA.id });
    await articles.publish({ id: tiePubSameDtB.id });

    const tieSameDtExpected = [tiePubSameDtA.id, tiePubSameDtB.id]
      .toSorted()
      .toReversed();

    const byWritten = await articles.list({});

    expect(byWritten.articles.map(({ id }) => id)).toEqual([
      neverPublished.id,
      earlyPub.id,
      ...tieSameDtExpected,
      tiePubOlderDt.id,
    ]);
    expect(byWritten.articles.some(({ id }) => id === draft.id)).toBe(false);

    expect(
      (await articles.list({ statuses: [] })).articles.map(({ id }) => id),
    ).toEqual(byWritten.articles.map(({ id }) => id));

    expect(
      (
        await articles.list({ statuses: ["published", "published"] })
      ).articles.map(({ id }) => id),
    ).toEqual([...tieSameDtExpected, tiePubOlderDt.id]);

    expect(
      (await articles.list({ statuses: ["unpublished"] })).articles.map(
        ({ id }) => id,
      ),
    ).toEqual([neverPublished.id, earlyPub.id]);

    expect(
      (await articles.list({ order: "published" })).articles.map(
        ({ id }) => id,
      ),
    ).toEqual([
      ...tieSameDtExpected,
      tiePubOlderDt.id,
      earlyPub.id,
      neverPublished.id,
    ]);

    expect(articleListStatus.safeParse("draft").success).toBe(false);
  });

  test("カバー画像を公開状態にかかわらず返し、消えた画像や未設定は null にすること", async () => {
    await using server = await createTestClient();
    await signInAsAdmin(server);
    const { articles, images } = server.client.admin;

    const [pubImg = "", unpubImg = "", procImg = "", deletedImg = ""] =
      await insertImages(server, [
        { status: "published" },
        { status: "unpublished", publishedAt: null },
        { status: "processing", publishedAt: null },
        { status: "published" },
      ]);

    await using connection = openTestDatabase(server);
    await connection.db.insert(deliveryImage).values([
      { imageId: pubImg, width: 1280, height: 853, fileKey: "pub-1280.avif" },
      { imageId: pubImg, width: 640, height: 427, fileKey: "pub-640.avif" },
      { imageId: unpubImg, width: 640, height: 480, fileKey: "unpub-640.avif" },
    ]);

    await images.delete({ id: deletedImg });

    const withPub = await articles.create(
      articleInput({
        slug: "with-pub",
        datetime: "2026-12-05T00:00:00.000Z",
        coverImageId: pubImg,
      }),
    );

    const withUnpub = await articles.create(
      articleInput({
        slug: "with-unpub",
        datetime: "2026-12-04T00:00:00.000Z",
        coverImageId: unpubImg,
      }),
    );

    const withProc = await articles.create(
      articleInput({
        slug: "with-proc",
        datetime: "2026-12-03T00:00:00.000Z",
        coverImageId: procImg,
      }),
    );

    const withDeleted = await articles.create(
      articleInput({
        slug: "with-deleted",
        datetime: "2026-12-02T00:00:00.000Z",
        coverImageId: deletedImg,
      }),
    );

    const withoutCover = await articles.create(
      articleInput({
        slug: "without-cover",
        datetime: "2026-12-01T00:00:00.000Z",
        coverImageId: null,
      }),
    );

    for (const item of [
      withPub,
      withUnpub,
      withProc,
      withDeleted,
      withoutCover,
    ]) {
      await articles.publish({ id: item.id });
    }

    const listed = await articles.list({});

    expect(listed.articles.map(({ id, cover }) => ({ id, cover }))).toEqual([
      {
        id: withPub.id,
        cover: {
          id: pubImg,
          deliveryImages: [
            { width: 640, height: 427, url: `/media/${pubImg}/640.avif` },
            { width: 1280, height: 853, url: `/media/${pubImg}/1280.avif` },
          ],
        },
      },
      {
        id: withUnpub.id,
        cover: {
          id: unpubImg,
          deliveryImages: [
            { width: 640, height: 480, url: `/media/${unpubImg}/640.avif` },
          ],
        },
      },
      {
        id: withProc.id,
        cover: { id: procImg, deliveryImages: [] },
      },
      { id: withDeleted.id, cover: null },
      { id: withoutCover.id, cover: null },
    ]);
  });
});

describe("下書きの一覧", () => {
  test("下書きだけを updatedAt 降順・ID 降順で返し、タグ・カバー・書き出しを含むこと", async () => {
    const { clock, set } = makeClock(new Date("2026-12-01T00:00:00.000Z"));
    await using server = await createTestClient({ clock });
    const { articles, tags } = server.client.admin;

    expect(await catchErrorCode(articles.drafts())).toBe("UNAUTHORIZED");
    await signInAsAdmin(server);

    const note = await tags.create({ name: "メモ" });

    const [coverImg = ""] = await insertImages(server, [
      { status: "unpublished", publishedAt: null },
    ]);

    await using connection = openTestDatabase(server);
    await connection.db.insert(deliveryImage).values({
      imageId: coverImg,
      width: 640,
      height: 480,
      fileKey: "draft-cover.avif",
    });

    const older = await articles.create(
      articleInput({
        slug: "draft-older",
        title: "古い下書き",
        body: "",
      }),
    );

    const published = await articles.create(
      articleInput({
        slug: "published-article",
        title: "公開済み",
        body: "公開本文",
      }),
    );

    await articles.publish({ id: published.id });

    set(new Date("2026-12-02T00:00:00.000Z"));

    const sameUpdatedA = await articles.create(
      articleInput({
        slug: "draft-same-a",
        title: "同時更新A",
        coverImageId: coverImg,
        body: "# 見出し\n\n**強調**と[リンク](https://example.com)\n\n::image{#019b0000-0000-7000-8000-000000000001}",
      }),
    );

    const sameUpdatedB = await articles.create(
      articleInput({
        slug: "draft-same-b",
        title: "同時更新B",
        body: "二番目の本文",
      }),
    );

    await articles.addTag({ id: sameUpdatedA.id, tagId: note.id });

    const { drafts } = await articles.drafts();

    const sameExpected = [sameUpdatedA.id, sameUpdatedB.id]
      .toSorted()
      .toReversed();

    expect(drafts.map(({ id }) => id)).toEqual([...sameExpected, older.id]);

    const itemA = drafts.find(({ id }) => id === sameUpdatedA.id);
    expect(itemA).toEqual({
      id: sameUpdatedA.id,
      title: "同時更新A",
      updatedAt: "2026-12-02T00:00:00.000Z",
      tags: [note],
      cover: {
        id: coverImg,
        deliveryImages: [
          { width: 640, height: 480, url: `/media/${coverImg}/640.avif` },
        ],
      },
      opening: "見出し 強調とリンク",
    });

    const itemOlder = drafts.find(({ id }) => id === older.id);
    expect(itemOlder?.opening).toBe("");
    expect(itemOlder?.cover).toBeNull();
  });
});

describe("記事の件数", () => {
  test("下書きを総数や状態別から除き、drafts はタグ条件を掛けずに返すこと", async () => {
    await using server = await createTestClient();
    const { articles, tags } = server.client.admin;

    expect(await catchErrorCode(articles.counts({}))).toBe("UNAUTHORIZED");
    await signInAsAdmin(server);

    expect(await articles.counts({})).toEqual({
      total: 0,
      untagged: 0,
      any: 0,
      all: 0,
      byStatus: [],
      drafts: 0,
    });

    const coast = await tags.create({ name: "海" });
    const winter = await tags.create({ name: "冬" });

    const draftTagged = await articles.create(
      articleInput({ slug: "draft-tagged", title: "タグ付き下書き" }),
    );

    await articles.create(
      articleInput({ slug: "draft-untagged", title: "タグ無し下書き" }),
    );
    await articles.addTag({ id: draftTagged.id, tagId: coast.id });

    expect(await articles.counts({ tags: [coast.id] })).toEqual({
      total: 0,
      untagged: 0,
      any: 0,
      all: 0,
      byStatus: [],
      drafts: 2,
    });

    const pubBoth = await articles.create(articleInput({ slug: "pub-both" }));
    const pubCoast = await articles.create(articleInput({ slug: "pub-coast" }));

    const unpubWinter = await articles.create(
      articleInput({ slug: "unpub-winter" }),
    );

    const unpubNone = await articles.create(
      articleInput({ slug: "unpub-none" }),
    );

    await articles.addTag({ id: pubBoth.id, tagId: coast.id });
    await articles.addTag({ id: pubBoth.id, tagId: winter.id });
    await articles.addTag({ id: pubCoast.id, tagId: coast.id });
    await articles.addTag({ id: unpubWinter.id, tagId: winter.id });

    await articles.publish({ id: pubBoth.id });
    await articles.publish({ id: pubCoast.id });
    await articles.unpublish({ id: unpubWinter.id });
    await articles.unpublish({ id: unpubNone.id });

    expect(await articles.counts({})).toEqual({
      total: 4,
      untagged: 1,
      any: 4,
      all: 4,
      byStatus: [
        { status: "published", count: 2 },
        { status: "unpublished", count: 2 },
      ],
      drafts: 2,
    });

    expect(await articles.counts({ tags: [coast.id, winter.id] })).toEqual({
      total: 4,
      untagged: 1,
      any: 3,
      all: 1,
      byStatus: [
        { status: "published", count: 2 },
        { status: "unpublished", count: 1 },
      ],
      drafts: 2,
    });

    expect(
      await articles.counts({
        tags: [coast.id.toUpperCase(), coast.id, winter.id],
        match: "all",
      }),
    ).toEqual({
      total: 4,
      untagged: 1,
      any: 3,
      all: 1,
      byStatus: [{ status: "published", count: 1 }],
      drafts: 2,
    });

    expect(await articles.counts({ tags: "untagged" })).toEqual({
      total: 4,
      untagged: 1,
      any: 1,
      all: 1,
      byStatus: [{ status: "unpublished", count: 1 }],
      drafts: 2,
    });
  });
});
