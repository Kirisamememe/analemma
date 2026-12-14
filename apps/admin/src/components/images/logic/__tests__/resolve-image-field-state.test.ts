import { ORPCError } from "@orpc/client";
import { describe, expect, test } from "bun:test";

import { resolveImageFieldState } from "../resolve-image-field-state";

import type { AdminImage } from "@/queries/image-query";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { SAMPLE_IMAGES } from "@/testing/sample-images";

const [sample] = createImageRoutes(SAMPLE_IMAGES).images();

if (sample === undefined) throw new Error("見本の画像がありません");

const [smallestDelivery] = sample.deliveryImages;

if (smallestDelivery === undefined) {
  throw new Error("配信用の画像がありません");
}

const retry = () => undefined;

const loaded = (image: AdminImage) => ({
  _tag: "Loaded" as const,
  data: { _tag: "Succeeded" as const, data: image },
});

describe("resolveImageFieldState", () => {
  test("未選択のときは Empty を返す", () => {
    expect(resolveImageFieldState(null, { _tag: "Loading" })).toEqual({
      _tag: "Empty",
    });
  });

  test("読み込み中のときは Loading を返す", () => {
    expect(resolveImageFieldState(sample.id, { _tag: "Loading" })).toEqual({
      _tag: "Loading",
    });
  });

  test("取得に失敗したときは再試行の関数と状態を付けて Failed を返す", () => {
    expect(
      resolveImageFieldState(sample.id, {
        _tag: "Failed",
        isRetrying: true,
        retry,
      }),
    ).toEqual({
      _tag: "Failed",
      isRetrying: true,
      onRetry: retry,
    });
  });

  test("画像が見つからなかったときは Missing を返す", () => {
    expect(
      resolveImageFieldState(sample.id, {
        _tag: "Loaded",
        data: {
          _tag: "Failed",
          code: "NOT_FOUND",
          error: new ORPCError("NOT_FOUND"),
        },
      }),
    ).toEqual({ _tag: "Missing" });
  });

  test("配信用の画像があるときは最小の URL と srcset を付けて Preview を返す", () => {
    const unpublished: AdminImage = {
      ...sample,
      title: null,
      alt: "海辺の風景",
      status: "unpublished",
    };

    const state = resolveImageFieldState(sample.id, loaded(unpublished));

    expect(state._tag).toBe("Preview");

    if (state._tag !== "Preview") throw new Error("Preview ではありません");

    expect(state.name).toBe("海辺の風景");
    expect(state.alt).toBe("海辺の風景");
    expect(state.badge).toBe("images.unpublished");
    expect(state.src).toBe(smallestDelivery.url);
    expect(state.srcSet).toContain(state.src);
    expect(state.width).toBe(smallestDelivery.width);
    expect(state.height).toBe(smallestDelivery.height);
  });

  test("公開済みでタイトルも alt も無いときは badge と name を undefined にする", () => {
    const untitled: AdminImage = {
      ...sample,
      title: null,
      alt: null,
      status: "published",
    };

    const state = resolveImageFieldState(sample.id, loaded(untitled));

    expect(state._tag).toBe("Preview");

    if (state._tag !== "Preview") throw new Error("Preview ではありません");

    expect(state.name).toBeUndefined();
    expect(state.alt).toBe("");
    expect(state.badge).toBeUndefined();
  });

  test.each([
    {
      status: "processing" as const,
      badge: "images.converting",
      tone: "info",
      isPending: true,
      message: "images.convertingImage",
    },
    {
      status: "unreadable" as const,
      badge: "images.conversionFailed",
      tone: "danger",
      isPending: false,
      message: "images.unreadable",
    },
    {
      status: "interrupted" as const,
      badge: "images.conversionFailed",
      tone: "danger",
      isPending: false,
      message: "images.interrupted",
    },
    {
      status: "unpublished" as const,
      badge: "images.unpublished",
      tone: "neutral",
      isPending: false,
      message: "images.noDeliveryImage",
    },
    {
      status: "published" as const,
      badge: undefined,
      tone: "neutral",
      isPending: false,
      message: "images.noDeliveryImage",
    },
  ])(
    "配信用の画像が無い $status のときは Unavailable を返す",
    ({ status, badge, tone, isPending, message }) => {
      const image: AdminImage = {
        ...sample,
        title: "青い海",
        status,
        deliveryImages: [],
      };

      expect(resolveImageFieldState(sample.id, loaded(image))).toEqual({
        _tag: "Unavailable",
        name: "青い海",
        badge,
        tone,
        isPending,
        message,
      });
    },
  );
});
