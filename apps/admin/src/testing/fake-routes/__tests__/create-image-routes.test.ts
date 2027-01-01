import { safe } from "@orpc/client";
import { describe, expect, test } from "bun:test";

import { createFakeApi } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";

const MISSING_ID = "019b0000-0000-7000-8000-0000000000ff";

const setUp = (count = 3) => {
  const server = createImageRoutes(
    Array.from({ length: count }, (_, index) => ({
      title: `画像 ${index + 1}`,
      published: index !== 1,
    })),
  );

  return { server, api: createFakeApi(server.routes).api };
};

describe("createImageRoutes", () => {
  test("一覧は渡した順(新しく追加した順)に返し、省いた alt・撮影日時・ISO 感度は null にする", async () => {
    const { api } = setUp();
    const { images, nextCursor } = await api.admin.images.list({});

    expect(images.map(({ title }) => title)).toEqual([
      "画像 1",
      "画像 2",
      "画像 3",
    ]);
    expect(images.map(({ status }) => status)).toEqual([
      "published",
      "unpublished",
      "published",
    ]);
    expect(images[0]).toMatchObject({ alt: null, takenAt: null, iso: null });
    expect(nextCursor).toBeNull();
  });

  test("配信用の画像は幅の小さい順に返す", async () => {
    const server = createImageRoutes([
      {
        deliveryImages: [
          { width: 2048, height: 1024, url: "/media/large.avif" },
          { width: 640, height: 320, url: "/media/small.avif" },
        ],
      },
    ]);

    const { api } = createFakeApi(server.routes);
    const { images } = await api.admin.images.list({});

    expect(images[0]?.deliveryImages.map(({ width }) => width)).toEqual([
      640, 2048,
    ]);
  });

  test("cursor の後ろの画像を、件数で区切って返す", async () => {
    const { api } = setUp(5);
    const first = await api.admin.images.list({ limit: 2 });

    expect(first.images.map(({ title }) => title)).toEqual([
      "画像 1",
      "画像 2",
    ]);

    const second = await api.admin.images.list({
      limit: 2,
      cursor: first.nextCursor ?? undefined,
    });

    expect(second.images.map(({ title }) => title)).toEqual([
      "画像 3",
      "画像 4",
    ]);

    const last = await api.admin.images.list({
      limit: 2,
      cursor: second.nextCursor ?? undefined,
    });

    expect(last.images.map(({ title }) => title)).toEqual(["画像 5"]);
    expect(last.nextCursor).toBeNull();
  });

  test("前後は、新しく追加した順で一つ新しい画像と一つ古い画像を返す", async () => {
    const { api, server } = setUp();
    const [first, second, third] = server.images();

    if (!first || !second || !third) throw new Error("画像が3枚必要です");

    expect(await api.admin.images.browseNeighbors({ id: second.id })).toEqual({
      previous: first.id,
      next: third.id,
    });
    expect(await api.admin.images.browseNeighbors({ id: first.id })).toEqual({
      previous: null,
      next: second.id,
    });
  });

  test("書き換えは変わったときだけ updatedAt を進める", async () => {
    const { api, server } = setUp();
    const [image] = server.images();

    if (image === undefined) throw new Error("画像がありません");

    const same = await api.admin.images.update({
      id: image.id,
      title: image.title,
      description: null,
      alt: null,
    });

    expect(same.updatedAt).toBe(image.updatedAt);

    const changed = await api.admin.images.update({
      id: image.id,
      title: "夕暮れ",
      description: null,
      alt: "山並み",
    });

    expect(changed).toMatchObject({ title: "夕暮れ", alt: "山並み" });
    expect(changed.updatedAt).not.toBe(image.updatedAt);
  });

  test("非公開にしても最後に公開した日時を残し、公開し直すと更新し、公開中の再公開では変えない", async () => {
    const { api, server } = setUp();
    const [image] = server.images();

    if (image === undefined) throw new Error("画像がありません");

    const again = await api.admin.images.publish({ id: image.id });

    expect(again.publishedAt).toBe(image.publishedAt);

    const hidden = await api.admin.images.unpublish({ id: image.id });

    expect(hidden).toMatchObject({
      status: "unpublished",
      publishedAt: image.publishedAt,
    });

    const republished = await api.admin.images.publish({ id: image.id });

    expect(republished.status).toBe("published");
    expect(republished.publishedAt).not.toBe(image.publishedAt);
  });

  test("消した画像は一覧から無くなり、無い画像の操作は NOT_FOUND で断る", async () => {
    const { api, server } = setUp();
    const [image] = server.images();

    if (image === undefined) throw new Error("画像がありません");

    await api.admin.images.delete({ id: image.id });
    expect(server.images()).toHaveLength(2);

    const [got] = await safe(api.admin.images.get({ id: MISSING_ID }));

    const [around] = await safe(
      api.admin.images.browseNeighbors({ id: MISSING_ID }),
    );

    const [published] = await safe(
      api.admin.images.publish({ id: MISSING_ID }),
    );

    const [deleted] = await safe(api.admin.images.delete({ id: image.id }));

    expect([got, around, published, deleted]).toMatchObject([
      { code: "NOT_FOUND" },
      { code: "NOT_FOUND" },
      { code: "NOT_FOUND" },
      { code: "NOT_FOUND" },
    ]);
  });

  test("送った画像は、MIME type か拡張子が画像なら先頭に足し、ほかは UNSUPPORTED_FORMAT で断る", async () => {
    const { api } = setUp(1);

    const uploadFile = (name: string, type: string) =>
      api.admin.images.upload({ photo: new File(["x"], name, { type }) });

    const jpeg = await uploadFile("a.jpg", "image/jpeg");
    const heic = await uploadFile("b.heic", "");

    expect(jpeg.title).toBe("a");
    expect(heic.title).toBe("b");
    expect(
      (await api.admin.images.list({})).images.map(({ id }) => id).slice(0, 2),
    ).toEqual([heic.id, jpeg.id]);
    expect((await safe(uploadFile("c.bmp", "image/bmp"))).error).toMatchObject({
      code: "UNSUPPORTED_FORMAT",
    });
  });

  test("replyNext で決めた応答を、次の1回だけ返す", async () => {
    const { api, server } = setUp();

    server.replyNext("admin/images/list", () => ({
      error: "INTERNAL_SERVER_ERROR",
      defined: false,
    }));

    const [error] = await safe(api.admin.images.list({}));

    expect(error).toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
    expect((await api.admin.images.list({})).images).toHaveLength(3);
  });
});
