import { expect, test } from "bun:test";

import images, {
  ManyImages,
  UploadCarousel,
} from "../routes/images/images-page.stories";
import viewer, {
  DelayedNavigation,
  TagCreateRetry,
} from "../routes/images/viewer/image-viewer-page.stories";
import { FromImages } from "../routes/tags/tags-page.stories";

import { loadTagUsage } from "@/features/tags/queries/manage-tags";
import { createFakeApi } from "@/testing/create-fake-api";

test.each([
  { screen: "画像一覧", createRoutes: images.args.createRoutes, count: 12 },
  {
    screen: "画像追加",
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
  "$screen の story で撮影情報と画像ごとのタグを保ち、使用中と未使用のタグを選べる",
  async ({ createRoutes, count }) => {
    if (createRoutes === undefined) {
      throw new Error("story の server が必要です");
    }

    const { api } = createFakeApi(createRoutes());
    const { tags } = await api.admin.tags.list({ scope: "images" });
    const usage = await loadTagUsage(api);
    const { images: library } = await api.admin.images.list({ limit: 100 });
    expect(library).toHaveLength(count);
    const [ridge, lake] = library;

    if (!ridge || !lake) throw new Error("稜線と湖の画像が必要です");

    const detail = await api.admin.images.get({ id: ridge.id });
    expect(detail.camera).toBe("FUJIFILM X-T5");
    const names = ridge.tags.map(({ name }) => name);
    expect(names.toSorted()).toEqual(
      ["山", "夕景", "旅", "稜線", "夕焼け"].toSorted(),
    );
    expect(names).toEqual(
      tags.flatMap(({ name }) => (names.includes(name) ? [name] : [])),
    );
    expect(lake.tags.map(({ name }) => name)).toContain("湖");
    expect(
      usage.find(({ name }) => name === "山")?.usage.images ?? 0,
    ).toBeGreaterThan(0);
    expect(
      usage.find(({ name }) => name === "プリント候補")?.usage.images,
    ).toBe(0);
  },
);
