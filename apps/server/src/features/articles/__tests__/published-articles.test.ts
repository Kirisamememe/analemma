import { expect, test } from "bun:test";

import { deliveryImage } from "@/db/schema/delivery-image";
import { image } from "@/db/schema/image";
import { openDatabase } from "@/platform/database";
import { toTestDatabaseTarget } from "@/platform/test-database/to-test-database-target";
import {
  TEST_NOW,
  TEST_ORIGIN,
  catchErrorCode,
  createTestClient,
  signInAsAdmin,
} from "@/test-client";

/** テストの DB に入れる画像の値。 */
type TestImageInput = {
  /** 画像の ID。 */
  readonly id: string;
  /** 公開状態。 */
  readonly status: "published" | "unpublished";
  /** タイトル。 */
  readonly title: string;
  /** 配信用の画像の幅(px)。 */
  readonly widths?: readonly number[];
};

const insertImage = async (databaseName: string, options: TestImageInput) => {
  await using connection = openDatabase({
    target: toTestDatabaseTarget(databaseName),
    logger: { write: () => undefined },
  });

  await connection.db.insert(image).values({
    id: options.id,
    title: options.title,
    alt: options.title,
    status: options.status,
    publishedAt: options.status === "published" ? TEST_NOW : null,
    createdAt: TEST_NOW,
    updatedAt: TEST_NOW,
  });

  if (options.widths && options.widths.length > 0) {
    await connection.db.insert(deliveryImage).values(
      options.widths.map((width) => ({
        imageId: options.id,
        width,
        height: width / 2,
        fileKey: `${options.id}-${width}.avif`,
      })),
    );
  }
};

test("公開している記事だけを返し、非公開や無い slug は NOT_FOUND になり、タグや内部列を返さないこと", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);

  const admin = server.client.admin;
  const api = server.internal().public.articles;

  expect(await catchErrorCode(api.get({ slug: "missing" }))).toBe("NOT_FOUND");

  const created = await admin.articles.create({
    slug: "first-note",
    title: "最初の手記",
    datetime: "2026-12-01T00:00:00.000Z",
    coverImageId: null,
    summary: "概要の文",
    body: "本文のテキスト",
  });

  const tag = await admin.tags.create({ name: "手記" });
  await admin.articles.addTag({ id: created.id, tagId: tag.id });

  expect(await catchErrorCode(api.get({ slug: "first-note" }))).toBe(
    "NOT_FOUND",
  );

  await admin.articles.publish({ id: created.id });

  const published = await api.get({ slug: "first-note" });
  expect(published).toEqual({
    slug: "first-note",
    title: "最初の手記",
    datetime: "2026-12-01T00:00:00.000Z",
    cover: null,
    summary: "概要の文",
    listedIn: [],
    body: "本文のテキスト",
    images: {},
    missingImage: {
      url: `${TEST_ORIGIN}/media/missing-image.svg`,
      width: 1200,
      height: 800,
    },
    publishedAt: TEST_NOW.toISOString(),
    updatedAt: TEST_NOW.toISOString(),
  });
  expect(Object.keys(published).toSorted()).toEqual([
    "body",
    "cover",
    "datetime",
    "images",
    "listedIn",
    "missingImage",
    "publishedAt",
    "slug",
    "summary",
    "title",
    "updatedAt",
  ]);

  await admin.articles.unpublish({ id: created.id });
  expect(await catchErrorCode(api.get({ slug: "first-note" }))).toBe(
    "NOT_FOUND",
  );

  await admin.articles.publish({ id: created.id });
  expect((await api.get({ slug: "first-note" })).slug).toBe("first-note");

  await admin.articles.delete({ id: created.id });
  expect(await catchErrorCode(api.get({ slug: "first-note" }))).toBe(
    "NOT_FOUND",
  );
});

test("カバーは、未設定なら null、非公開か存在しなければ available: false、公開中なら配信用の絶対 URL 付きで返し、本文に無ければ images に入れないこと", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);

  const coverId = crypto.randomUUID();
  const missingId = crypto.randomUUID();

  await insertImage(server.databaseName, {
    id: coverId,
    status: "unpublished",
    title: "カバー写真",
    widths: [1280, 640],
  });

  const admin = server.client.admin;
  const api = server.internal().public;

  const created = await admin.articles.create({
    slug: "cover-test",
    title: "カバーの記事",
    datetime: "2026-12-01T00:00:00.000Z",
    coverImageId: coverId,
    summary: null,
    body: "本文に画像は無い",
  });

  await admin.articles.publish({ id: created.id });

  const beforePublish = await api.articles.get({ slug: "cover-test" });
  expect(beforePublish.cover).toEqual({ available: false });
  expect(beforePublish.images).toEqual({});

  await admin.images.publish({ id: coverId });
  const expectedCover = await api.images.get({ id: coverId });
  expect(expectedCover.deliveryImages).toEqual([
    {
      width: 640,
      height: 320,
      url: `${TEST_ORIGIN}/media/${coverId}/640.avif`,
    },
    {
      width: 1280,
      height: 640,
      url: `${TEST_ORIGIN}/media/${coverId}/1280.avif`,
    },
  ]);

  const withCover = await api.articles.get({ slug: "cover-test" });
  expect(withCover.cover).toEqual({ available: true, image: expectedCover });
  expect(withCover.images).toEqual({});

  await admin.images.unpublish({ id: coverId });
  expect((await api.articles.get({ slug: "cover-test" })).cover).toEqual({
    available: false,
  });

  await admin.images.delete({ id: coverId });
  expect((await api.articles.get({ slug: "cover-test" })).cover).toEqual({
    available: false,
  });

  const recovered = await admin.articles.update({
    id: created.id,
    baseUpdatedAt: created.updatedAt,
    slug: "cover-test",
    title: "カバーの記事",
    datetime: "2026-12-01T00:00:00.000Z",
    coverImageId: missingId,
    summary: null,
    body: "本文に画像は無い",
  });

  expect((await api.articles.get({ slug: "cover-test" })).cover).toEqual({
    available: false,
  });

  await admin.articles.update({
    id: created.id,
    baseUpdatedAt: recovered.updatedAt,
    slug: "cover-test",
    title: "カバーの記事",
    datetime: "2026-12-01T00:00:00.000Z",
    coverImageId: null,
    summary: null,
    body: "本文に画像は無い",
  });
  expect((await api.articles.get({ slug: "cover-test" })).cover).toBeNull();
});

test("本文の画像は公開しているものだけを返し、UUID の形でない ID や非公開・無い画像は 500 にせず無い画像と同じように扱うこと", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);

  const sharedId = crypto.randomUUID();
  const bodyOnlyId = crypto.randomUUID();
  const unpublishedId = crypto.randomUUID();
  const missingId = crypto.randomUUID();
  const upperBodyId = bodyOnlyId.toUpperCase();

  await insertImage(server.databaseName, {
    id: sharedId,
    status: "published",
    title: "共通の写真",
    widths: [640],
  });
  await insertImage(server.databaseName, {
    id: bodyOnlyId,
    status: "published",
    title: "本文の写真",
    widths: [640],
  });
  await insertImage(server.databaseName, {
    id: unpublishedId,
    status: "unpublished",
    title: "非公開の写真",
  });

  const body = [
    `::image{#${sharedId}}`,
    "",
    `::image[大文字 ID]{#${upperBodyId}}`,
    "",
    `::image{#${sharedId}}`,
    "",
    `::image{#${unpublishedId}}`,
    "",
    `::image{#${missingId}}`,
    "",
    "::image{#foo}",
    "",
    "::image{#not-a-uuid}",
  ].join("\n");

  const admin = server.client.admin;
  const api = server.internal().public;

  const created = await admin.articles.create({
    slug: "body-images",
    title: "本文画像の記事",
    datetime: "2026-12-01T00:00:00.000Z",
    coverImageId: sharedId,
    summary: null,
    body,
  });

  await admin.articles.publish({ id: created.id });

  const sharedImage = await api.images.get({ id: sharedId });
  const bodyOnlyImage = await api.images.get({ id: bodyOnlyId });

  const published = await api.articles.get({ slug: "body-images" });
  expect(published.cover).toEqual({ available: true, image: sharedImage });
  expect(published.images).toEqual({
    [sharedId]: sharedImage,
    [upperBodyId]: bodyOnlyImage,
  });

  await admin.images.delete({ id: bodyOnlyId });
  expect((await api.articles.get({ slug: "body-images" })).images).toEqual({
    [sharedId]: sharedImage,
  });
});

test("本文の画像が非公開のときと削除されたときで、公開 API の応答が同じになること", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);

  const id = crypto.randomUUID();

  await insertImage(server.databaseName, {
    id,
    status: "unpublished",
    title: "非公開の写真",
    widths: [640],
  });

  const admin = server.client.admin;
  const api = server.internal().public.articles;

  const created = await admin.articles.create({
    slug: "missing-image",
    title: "画像の無い記事",
    datetime: "2026-12-01T00:00:00.000Z",
    coverImageId: null,
    summary: null,
    body: `::image[雪道]{#${id}}`,
  });

  await admin.articles.publish({ id: created.id });

  const whileUnpublished = await api.get({ slug: "missing-image" });

  await admin.images.delete({ id });

  expect(whileUnpublished.images).toEqual({});
  expect(await api.get({ slug: "missing-image" })).toEqual(whileUnpublished);
});
