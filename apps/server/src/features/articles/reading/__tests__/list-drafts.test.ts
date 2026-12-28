import { describe, expect, test } from "bun:test";

import type { ContractInputs } from "@analemma/contract";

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

describe("下書きの一覧", () => {
  test("公開中と非公開を除いて下書きだけを updatedAt 降順・ID 降順で返し、タグ・カバー・書き出しを含むこと", async () => {
    const { clock, set } = makeClock(new Date("2026-12-01T00:00:00.000Z"));
    await using server = await createTestClient({ clock });
    const { articles, tags } = server.client.admin;

    expect(await catchErrorCode(articles.list({}))).toBe("UNAUTHORIZED");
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
      articleInput({ slug: "draft-older", title: "古い下書き", body: "" }),
    );

    const editedLater = await articles.create(
      articleInput({
        slug: "draft-edited-later",
        title: "後から更新する下書き",
        body: "初期本文",
      }),
    );

    const published = await articles.create(
      articleInput({
        slug: "published-article",
        title: "公開済み",
        body: "公開本文",
      }),
    );

    const unpublished = await articles.create(
      articleInput({
        slug: "unpublished-article",
        title: "非公開済み",
        body: "非公開本文",
      }),
    );

    await articles.publish({ id: published.id });
    await articles.unpublish({ id: unpublished.id });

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

    set(new Date("2026-12-03T00:00:00.000Z"));
    await articles.update({
      id: editedLater.id,
      baseUpdatedAt: editedLater.updatedAt,
      slug: editedLater.slug,
      title: "更新後の下書き",
      datetime: editedLater.datetime,
      coverImageId: null,
      summary: null,
      body: "更新後の本文",
    });

    const { drafts } = await articles.list({});

    const sameExpected = [sameUpdatedA.id, sameUpdatedB.id]
      .toSorted()
      .toReversed();

    expect(drafts.map(({ id }) => id)).toEqual([
      editedLater.id,
      ...sameExpected,
      older.id,
    ]);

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

  test("excludesDrafts を渡すと、公開中と非公開の記事は返し、下書きは返さないこと", async () => {
    await using server = await createTestClient();
    const { articles } = server.client.admin;
    await signInAsAdmin(server);

    const draft = await articles.create(articleInput({ slug: "draft" }));

    const published = await articles.create(
      articleInput({ slug: "published" }),
    );

    const hidden = await articles.create(articleInput({ slug: "unpublished" }));
    await articles.publish({ id: published.id });
    await articles.unpublish({ id: hidden.id });

    const all = await articles.list({});
    const listed = await articles.list({ excludesDrafts: true });

    expect(all.drafts.map(({ id }) => id)).toEqual([draft.id]);
    expect(listed.drafts).toEqual([]);
    expect(listed.articles).toEqual(all.articles);
    expect(listed.articles.map(({ id }) => id).toSorted()).toEqual(
      [published.id, hidden.id].toSorted(),
    );
  });
});
