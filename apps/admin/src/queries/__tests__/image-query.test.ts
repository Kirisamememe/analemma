import { describe, expect, test } from "bun:test";

import { IMAGE_BATCH_MAX } from "@analemma/contract";

import {
  imagesByIdQueryKey,
  loadImage,
  loadImagesById,
  settleLoadedImage,
} from "../image-query";

import { createFakeApi } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";

const setUp = () => {
  const [image] = createImageRoutes([
    { title: "保存したタイトル", status: "processing" },
  ]).images();

  if (image === undefined) throw new Error("画像がありません");

  const converted = {
    ...image,
    title: null,
    status: "published" as const,
    publishedAt: "2026-01-01T00:00:00.000Z",
    deliveryImages: [{ width: 640, height: 480, url: "/media/a/640.avif" }],
  };

  return { image, converted };
};

describe("loadImage", () => {
  test("画像を読み、無ければ NOT_FOUND の結果を返す", async () => {
    const server = createImageRoutes([{ title: "夕暮れ" }]);
    const { api } = createFakeApi(server.routes);
    const [image] = server.images();

    if (image === undefined) throw new Error("画像がありません");

    expect(await loadImage(api, image.id)).toEqual({
      _tag: "Succeeded",
      data: image,
    });
    expect(
      await loadImage(api, "019b0000-0000-7000-8000-0000000000ff"),
    ).toMatchObject({ _tag: "Failed", code: "NOT_FOUND" });
  });
});

describe("loadImagesById", () => {
  test("公開していない画像も含めて、渡した順によらず ID の昇順に読み、無い画像を除く", async () => {
    const server = createImageRoutes([
      { title: "夕暮れ" },
      { title: "朝焼け", published: false },
    ]);

    const { api } = createFakeApi(server.routes);
    const [first, second] = server.images();

    if (first === undefined || second === undefined) {
      throw new Error("画像がありません");
    }

    expect(
      await loadImagesById(api, [
        second.id.toUpperCase(),
        "019b0000-0000-7000-8000-0000000000ff",
        first.id,
        second.id,
      ]),
    ).toEqual([first, second].toSorted((a, b) => a.id.localeCompare(b.id)));
    expect(await loadImagesById(api, [])).toEqual([]);
  });

  test("1回に引ける枚数を超える ID は、分けて読む", async () => {
    const server = createImageRoutes(
      Array.from({ length: IMAGE_BATCH_MAX + 1 }, (_, index) => ({
        title: String(index),
      })),
    );

    const { api, calls } = createFakeApi(server.routes);
    const ids = server.images().map(({ id }) => id);

    expect((await loadImagesById(api, ids)).map(({ id }) => id)).toEqual(
      ids.toSorted(),
    );
    expect(
      calls.filter((path) => path === "admin/images/getMany"),
    ).toHaveLength(2);
  });
});

describe("imagesByIdQueryKey", () => {
  test("ID の順と大文字小文字と重複の有無が違っても、同じキーになる", () => {
    const a = "019b0000-0000-7000-8000-00000000000a";
    const b = "019b0000-0000-7000-8000-00000000000b";

    expect(imagesByIdQueryKey([b, a.toUpperCase(), b])).toEqual(
      imagesByIdQueryKey([a, b]),
    );
  });
});

describe("settleLoadedImage", () => {
  test("変換中のままなら、読み込んだ画像を書き換えない", () => {
    const { image } = setUp();

    expect(
      settleLoadedImage({ _tag: "Succeeded", data: image }),
    ).toBeUndefined();
  });

  test("変換を終えていたら、状態と配信用の画像だけを差し替え、読み込んだタイトルを保つ", () => {
    const { image, converted } = setUp();
    const settle = settleLoadedImage({ _tag: "Succeeded", data: converted });

    expect(settle?.({ _tag: "Succeeded", data: image })).toEqual({
      _tag: "Succeeded",
      data: { ...converted, title: "保存したタイトル" },
    });
  });

  test("読み込んだ画像が変換を終えていたら、取り直した結果で書き戻さない", () => {
    const { image, converted } = setUp();
    const current = { _tag: "Succeeded", data: converted } as const;

    const settle = settleLoadedImage({
      _tag: "Succeeded",
      data: { ...image, status: "unpublished" },
    });

    expect(settle?.(current)).toBe(current);
  });

  test("取り直した画像が無くなっていたら、読み込んだ画像を、無いという結果に替える", async () => {
    const { image } = setUp();
    const { api } = createFakeApi(createImageRoutes([]).routes);
    const missing = await loadImage(api, image.id);

    expect(
      settleLoadedImage(missing)?.({ _tag: "Succeeded", data: image }),
    ).toBe(missing);
  });
});
