import { expect, test } from "bun:test";

import images, {
  ManyImages,
  UploadCarousel,
} from "../routes/images/images-page.stories";
import { FromImages } from "../routes/images/tags/image-tags-page.stories";
import viewer, {
  DelayedNavigation,
  TagCreateRetry,
} from "../routes/images/viewer/image-viewer-page.stories";

import { createFakeApi } from "@/testing/create-fake-api";

test.each([
  { screen: "画像一覧", createRoutes: images.args.createRoutes, count: 12 },
  {
    screen: "写真追加",
    createRoutes: UploadCarousel.args?.createRoutes,
    count: 12,
  },
  { screen: "ビューア", createRoutes: viewer.args.createRoutes, count: 12 },
  {
    screen: "前後移動",
    createRoutes: DelayedNavigation.args?.createRoutes,
    count: 12,
  },
  {
    screen: "タグの作成と再試行",
    createRoutes: TagCreateRetry.args?.createRoutes,
    count: 12,
  },
  {
    screen: "タグ管理へ移る一覧",
    createRoutes: FromImages.args?.createRoutes,
    count: 2,
  },
  {
    screen: "複数ページの一覧",
    createRoutes: ManyImages.args?.createRoutes,
    count: 96,
  },
])(
  "$screen の story で撮影情報と写真ごとのタグを保ち、使用中と未使用のタグを選べる",
  async ({ createRoutes, count }) => {
    if (createRoutes === undefined) {
      throw new Error("story の server が必要です");
    }

    const { api } = createFakeApi(createRoutes());
    const { tags } = await api.admin.imageTags.list({});
    const { images: library } = await api.admin.images.list({ limit: 100 });
    expect(library).toHaveLength(count);
    const [ridge, lake] = library;

    if (!ridge || !lake) throw new Error("稜線と湖の写真が必要です");

    const detail = await api.admin.images.get({ id: ridge.id });
    expect(detail.camera).toBe("FUJIFILM X-T5");
    expect(ridge.tags.map(({ name }) => name)).toEqual([
      "山",
      "夕景",
      "旅",
      "稜線",
      "夕焼け",
    ]);
    expect(lake.tags.map(({ name }) => name)).toContain("湖");
    expect(
      tags.find(({ name }) => name === "山")?.imageCount ?? 0,
    ).toBeGreaterThan(0);
    expect(tags.find(({ name }) => name === "プリント候補")?.imageCount).toBe(
      0,
    );
  },
);
