import { IMAGE_BATCH_MAX } from "@analemma/contract";

import type { ApiClient, ApiOutputs } from "@/api/api-types";
import { callApi } from "@/api/call-api";

/** 管理用 API が返す、1つの画像。 */
export type AdminImage = ApiOutputs["admin"]["images"]["get"];

/** 画像の query のキーの prefix。 */
export const IMAGE_QUERY_KEY = ["admin", "images", "get"] as const;

/** 画像の、query のキー。 */
export const imageQueryKey = (id: string | null) =>
  [...IMAGE_QUERY_KEY, id?.toLowerCase() ?? null] as const;

/** 変換中の画像の取り直しの、query のキー。 */
export const conversionQueryKey = (id: string | null) =>
  ["admin", "images", "conversion", id?.toLowerCase() ?? null] as const;

/** 画像を読む。 */
export const loadImage = (api: ApiClient, id: string) =>
  callApi(api.admin.images.get({ id }), ["NOT_FOUND"]);

const uniqueIds = (ids: readonly string[]): string[] =>
  [...new Set(ids.map((id) => id.toLowerCase()))].toSorted();

/** ID で指定した画像の、query のキー。 */
export const imagesByIdQueryKey = (ids: readonly string[]) =>
  ["admin", "images", "getMany", uniqueIds(ids)] as const;

/** ID で指定した画像を、公開していない画像も含めて、ID の昇順にまとめて読む。 */
export const loadImagesById = async (
  api: ApiClient,
  ids: readonly string[],
): Promise<AdminImage[]> => {
  const unique = uniqueIds(ids);

  const batches = await Promise.all(
    Array.from(
      { length: Math.ceil(unique.length / IMAGE_BATCH_MAX) },
      (_, index) =>
        api.admin.images.getMany({
          ids: unique.slice(
            index * IMAGE_BATCH_MAX,
            (index + 1) * IMAGE_BATCH_MAX,
          ),
        }),
    ),
  );

  return batches.flatMap(({ images }) => images);
};

/** 画像を読んだ結果。 */
export type LoadedImage = Awaited<ReturnType<typeof loadImage>>;

/** 変換中の画像を取り直す間隔(ms)。 */
export const CONVERSION_POLL_MS = 2000;

/** 画像の変換が終わるのを待っているか。 */
export const isConverting = (image: Pick<AdminImage, "status">): boolean =>
  image.status === "processing";

/** 画像の変換を終えて、公開か非公開にできるか。 */
export const isConverted = (image: Pick<AdminImage, "status">): boolean =>
  image.status === "published" || image.status === "unpublished";

/** 取り直した変換中の画像の結果から、読み込んだその画像を書き換える関数を作る。 */
export const settleLoadedImage = (loaded: LoadedImage) => {
  if (loaded._tag === "Failed") return (): LoadedImage => loaded;

  const { status, publishedAt, deliveryImages } = loaded.data;

  return status === "processing"
    ? undefined
    : (current: LoadedImage): LoadedImage =>
        current._tag === "Succeeded" && isConverting(current.data)
          ? {
              ...current,
              data: { ...current.data, status, publishedAt, deliveryImages },
            }
          : current;
};
