import { expect, test } from "bun:test";

import { createFakeApi } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import {
  createPublishedValuesRoute,
  toFakePublishedImage,
} from "@/testing/fake-routes/published-values";

const TAG = "019d0000-0000-7000-8000-000000000001";

const [shown, hidden] = createImageRoutes([
  {
    title: "稜線",
    deliveryImages: [{ url: "/media/a.webp", width: 640, height: 427 }],
  },
  { title: "下書き", published: false },
]).images();

if (shown === undefined || hidden === undefined) throw new Error("画像が無い");

test("公開中の画像だけを、管理用の値を除いて絶対 URL で返すこと", () => {
  const value = toFakePublishedImage(shown);

  expect(value).toMatchObject({
    available: true,
    image: { title: "稜線", deliveryImages: [{ width: 640 }] },
  });
  expect(value).not.toHaveProperty("image.tags");
  expect(toFakePublishedImage(hidden)).toEqual({ available: false });
});

test("記事は初めの3件と件数を返すこと", async () => {
  const articles = ["a", "b", "c", "d"].map((slug) => ({
    slug,
    title: slug,
    datetime: "2026-01-01T00:00:00Z",
    cover: null,
    summary: null,
    listedIn: [],
  }));

  const { api } = createFakeApi(
    createPublishedValuesRoute({
      images: [shown],
      collections: { [TAG]: articles },
    }),
  );

  const { images, collections } = await api.admin.pageModules.publishedValues({
    imageIds: [shown.id],
    tagIds: [TAG],
  });

  expect(images[shown.id]).toEqual(toFakePublishedImage(shown));
  expect(collections[TAG]?.total).toBe(4);
  expect(collections[TAG]?.articles).toHaveLength(3);
});
