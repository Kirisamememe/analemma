import { ORPCError } from "@orpc/client";
import { QueryClient } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import { describe, expect, test } from "bun:test";

import {
  FILTERED_IMAGES_KEY,
  findNextConverting,
  type ImageListOptions,
  imagePickerKey,
  imagesListKey,
  loadImagesPage,
  IMAGE_PICKER_KEY,
  IMAGES_QUERY_KEY,
  prependImage,
  settleImageLists,
  syncImageLists,
  settleListedImage,
} from "../images-query";

import { useApiCache } from "@/api/server-state/server-state";
import { createFakeApi } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { withQueryClient } from "@/testing/hook-wrappers";

describe("loadImagesPage", () => {
  test("cursor を省くと最初のページを、渡すとその続きを読む", async () => {
    const server = createImageRoutes(
      Array.from({ length: 51 }, (_, index) => ({
        title: `画像 ${index + 1}`,
      })),
    );

    const { api } = createFakeApi(server.routes);
    const first = await loadImagesPage(api, {});

    expect(first.images).toHaveLength(50);
    expect(first.nextCursor).not.toBeNull();

    const rest = await loadImagesPage(api, {
      cursor: first.nextCursor ?? undefined,
    });

    expect(rest.images.map(({ title }) => title)).toEqual(["画像 51"]);
    expect(rest.nextCursor).toBeNull();
  });
});

describe("prependImage", () => {
  test("最初のページに、新しく足した順を保って足し、読んである画像は動かさない", async () => {
    const server = createImageRoutes([{ title: "前から" }]);
    const { api } = createFakeApi(server.routes);

    const older = await api.admin.images.upload({
      photo: new File(["x"], "older.jpg", { type: "image/jpeg" }),
    });

    const newer = await api.admin.images.upload({
      photo: new File(["x"], "newer.jpg", { type: "image/jpeg" }),
    });

    const page = await loadImagesPage(api, {});

    const withoutOlder = {
      ...page,
      images: page.images.filter(({ id }) => id !== older.id),
    };

    expect(prependImage(older)(page, 0)).toBe(page);
    expect(
      prependImage(older)(withoutOlder, 0).images.map(({ id }) => id),
    ).toEqual(page.images.map(({ id }) => id));
    expect(prependImage(newer)(page, 1)).toBe(page);
  });
});

const listed = (id: string, status: "processing" | "published") => ({
  id,
  status,
});

describe("findNextConverting", () => {
  test("ページをまたいで、いちばん先に受け取った変換中の画像の ID を返す", () => {
    const pages = [
      { images: [listed("5", "processing"), listed("4", "published")] },
      { images: [listed("3", "processing"), listed("2", "processing")] },
    ];

    expect(findNextConverting(pages)).toBe("2");
  });

  test("変換中の画像が無ければ null を返す", () => {
    expect(findNextConverting([{ images: [listed("1", "published")] }])).toBe(
      null,
    );
    expect(findNextConverting([])).toBe(null);
  });
});

const listedImages = () => {
  const server = createImageRoutes([
    { title: "保存したタイトル", status: "processing" },
    { title: "港" },
  ]);

  const [converting, harbor] = server.images();

  if (converting === undefined || harbor === undefined) {
    throw new Error("画像が2枚必要です");
  }

  const page = { images: [converting, harbor], nextCursor: null };

  return { converting, harbor, page };
};

describe("settleListedImage", () => {
  test("変換中のままなら、一覧を書き換えない", () => {
    const { converting } = listedImages();

    expect(
      settleListedImage(converting.id, { _tag: "Succeeded", data: converting }),
    ).toBeUndefined();
  });

  test("変換を終えていたら、その画像の状態と配信用の画像だけを差し替え、一覧にあるタイトルを保つ", () => {
    const { converting, harbor, page } = listedImages();

    const settle = settleListedImage(converting.id, {
      _tag: "Succeeded",
      data: {
        ...converting,
        title: null,
        status: "published",
        publishedAt: harbor.publishedAt,
        deliveryImages: [{ width: 640, height: 480, url: "/media/a/640.avif" }],
      },
    });

    const settled = settle?.(page);

    expect(settled?.images[0]).toMatchObject({
      title: "保存したタイトル",
      status: "published",
      deliveryImages: [{ width: 640 }],
    });
    expect(settled?.images[1]).toBe(harbor);
  });

  test("画像が無くなっていたら、一覧から外す", () => {
    const { converting, harbor, page } = listedImages();

    const settle = settleListedImage(converting.id, {
      _tag: "Failed",
      code: "NOT_FOUND",
      error: new ORPCError("NOT_FOUND"),
    });

    expect(settle?.(page).images).toEqual([harbor]);
  });
});

test("状態だけの絞り込みも一覧と画像を選ぶ Dialog の条件に含める", () => {
  const options: ImageListOptions = { statuses: ["processing"] };
  expect(imagesListKey(options)).toEqual([...FILTERED_IMAGES_KEY, options]);
  expect(imagePickerKey(options)).toEqual([
    ...IMAGE_PICKER_KEY,
    "filtered",
    options,
  ]);
});

describe("imagePickerKey", () => {
  test("既定の条件では IMAGE_PICKER_KEY を、絞り込みや並べ替えがあれば同じ接頭辞のキーを返す", () => {
    expect(imagePickerKey({})).toBe(IMAGE_PICKER_KEY);
    expect(imagePickerKey({ order: "taken" })).toEqual([
      ...IMAGE_PICKER_KEY,
      "filtered",
      { order: "taken" },
    ]);
    expect(imagePickerKey({ tags: "untagged" })).toEqual([
      ...IMAGE_PICKER_KEY,
      "filtered",
      { tags: "untagged" },
    ]);
  });
});

describe("settleImageLists", () => {
  test("変換中のままなら、どの一覧にも触れず、変換を終えていたら、一覧と画像を選ぶ Dialog の一覧のその画像を差し替える", async () => {
    const { converting, page } = listedImages();
    const client = new QueryClient();
    const filteredPicker = imagePickerKey({ order: "taken" });
    const keys = [IMAGES_QUERY_KEY, IMAGE_PICKER_KEY, filteredPicker];

    for (const key of keys) {
      client.setQueryData(key, { pageParams: [undefined], pages: [page] });
    }

    const { result } = renderHook(() => useApiCache(), {
      wrapper: withQueryClient(client),
    });

    const firstPages = () =>
      keys.map(
        (key) =>
          client.getQueryData<Record<"pages", (typeof page)[]>>(key)?.pages[0],
      );

    await settleImageLists(result.current, {
      id: converting.id,
      loaded: { _tag: "Succeeded", data: converting },
    });
    expect(firstPages()).toEqual([page, page, page]);

    await settleImageLists(result.current, {
      id: converting.id,
      loaded: {
        _tag: "Succeeded",
        data: { ...converting, status: "published" },
      },
    });

    expect(firstPages().map((current) => current?.images[0]?.status)).toEqual([
      "published",
      "published",
      "published",
    ]);
    expect(page.images[0]?.status).toBe("processing");
  });
});

test("変換を終えたら条件付きの一覧を無効にし、既定の一覧は取り直さずに更新する", async () => {
  const { converting, page } = listedImages();
  const client = new QueryClient();

  const { result } = renderHook(() => useApiCache(), {
    wrapper: withQueryClient(client),
  });

  const original = imagesListKey({});
  const processing = imagesListKey({ statuses: ["processing"] });
  const failed = imagesListKey({ statuses: ["failed"] });
  const picker = imagePickerKey({ statuses: ["processing"] });

  for (const key of [original, processing, picker]) {
    client.setQueryData(key, { pageParams: [undefined], pages: [page] });
  }

  client.setQueryData(failed, {
    pageParams: [undefined],
    pages: [{ images: [], nextCursor: null }],
  });
  await settleImageLists(result.current, {
    id: converting.id,
    loaded: {
      _tag: "Succeeded",
      data: { ...converting, status: "interrupted" },
    },
  });

  for (const key of [processing, failed, picker]) {
    expect(client.getQueryState(key)?.isInvalidated).toBe(true);
  }

  expect(client.getQueryState(original)?.isInvalidated).toBe(false);
});

test("syncImageLists は変換や削除のない通常の画像を読んだだけでは条件付きの一覧を無効にしない", async () => {
  const { converting } = listedImages();
  const published = { ...converting, status: "published" as const };
  const initialPage = { images: [published], nextCursor: null };
  const client = new QueryClient();

  const { result } = renderHook(() => useApiCache(), {
    wrapper: withQueryClient(client),
  });

  const sorted = imagesListKey({ order: "taken" });
  const filtered = imagesListKey({ statuses: ["published"] });
  const picker = imagePickerKey({ statuses: ["published"] });

  for (const key of [sorted, filtered, picker]) {
    client.setQueryData(key, {
      pageParams: [undefined],
      pages: [initialPage],
    });
  }

  await syncImageLists(result.current, {
    id: published.id,
    loaded: { _tag: "Succeeded", data: published },
  });

  for (const key of [sorted, filtered, picker]) {
    expect(client.getQueryState(key)?.isInvalidated).toBe(false);
  }

  await syncImageLists(result.current, {
    id: published.id,
    loaded: {
      _tag: "Failed",
      code: "NOT_FOUND",
      error: new ORPCError("NOT_FOUND"),
    },
  });

  for (const key of [sorted, filtered, picker]) {
    expect(client.getQueryState(key)?.isInvalidated).toBe(true);
  }
});
