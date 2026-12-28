import { describe, expect, test } from "bun:test";

import type { ContractInputs } from "@analemma/contract";

import { deliveryImage } from "@/db/schema/delivery-image";
import {
  catchErrorCode,
  createTestClient,
  insertImages,
  openTestDatabase,
  signInAsAdmin,
} from "@/test-client";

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
  test("未認証は UNAUTHORIZED を返し、認証後は公開中と非公開の全件をカバー付きで日時降順に返し、下書きを混ぜないこと", async () => {
    await using server = await createTestClient();
    const { articles, images } = server.client.admin;

    expect(await catchErrorCode(articles.list({}))).toBe("UNAUTHORIZED");
    await signInAsAdmin(server);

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

    const draft = await articles.create(
      articleInput({
        slug: "draft-item",
        datetime: "2026-12-10T00:00:00.000Z",
        coverImageId: pubImg,
      }),
    );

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

    await articles.publish({ id: withPub.id });
    await articles.unpublish({ id: withUnpub.id });
    await articles.publish({ id: withProc.id });
    await articles.publish({ id: withDeleted.id });
    await articles.publish({ id: withoutCover.id });

    const listed = await articles.list({});

    expect(listed.articles.some(({ id }) => id === draft.id)).toBe(false);
    expect(
      listed.articles.map(({ id, status, cover }) => ({ id, status, cover })),
    ).toEqual([
      {
        id: withPub.id,
        status: "published",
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
        status: "unpublished",
        cover: {
          id: unpubImg,
          deliveryImages: [
            { width: 640, height: 480, url: `/media/${unpubImg}/640.avif` },
          ],
        },
      },
      {
        id: withProc.id,
        status: "published",
        cover: { id: procImg, deliveryImages: [] },
      },
      { id: withDeleted.id, status: "published", cover: null },
      { id: withoutCover.id, status: "published", cover: null },
    ]);
  });
});
