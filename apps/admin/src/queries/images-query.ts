import type { ApiClient, ApiInputs, ApiOutputs } from "@/api/api-types";
import type { useApiCache } from "@/api/server-state/server-state";
import { IMAGE_COUNTS_KEY } from "@/queries/image-counts-query";
import type { LoadedImage } from "@/queries/image-query";

/** 画像の一覧の、query のキー。 */
export const IMAGES_QUERY_KEY = ["admin", "images", "list"] as const;

/** 画像を選ぶ Dialog の query のキー。 */
export const IMAGE_PICKER_KEY = ["admin", "images", "picker"] as const;

/** 一覧とビューアの前後移動に渡す絞り込みと並び順。 */
export type ImageListOptions = Pick<
  ApiInputs["admin"]["images"]["list"],
  "tags" | "match" | "statuses" | "order"
>;

/** 絞り込みや並び替えを指定した一覧の query のキーの頭。 */
export const FILTERED_IMAGES_KEY = [...IMAGES_QUERY_KEY, "filtered"] as const;

/** 画像の前後の query のキーの頭。 */
export const IMAGE_NEIGHBORS_QUERY_KEY = [
  "admin",
  "images",
  "neighbors",
] as const;

const byStatus = (prefix: readonly string[]) =>
  [...prefix, "statuses"] as const;

const listKey = (prefix: readonly string[], options: ImageListOptions) => {
  const filtered = [...prefix, "filtered"];

  if (options.statuses !== undefined) {
    return [...byStatus(filtered), options] as const;
  }

  return options.tags === undefined && options.order === undefined
    ? prefix
    : ([...filtered, options] as const);
};

/** 絞り込みと並び順に対応する一覧の query のキー。 */
export const imagesListKey = (options: ImageListOptions) =>
  listKey(IMAGES_QUERY_KEY, options);

/** 画像を選ぶ Dialog の一覧の query のキー。 */
export const imagePickerKey = (options: ImageListOptions) =>
  listKey(IMAGE_PICKER_KEY, options);

/** 状態で絞り込んだ一覧の query のキーの頭。 */
export const STATUS_IMAGES_KEY = byStatus(FILTERED_IMAGES_KEY);

/** 状態で絞り込んだ画像の前後の query のキーの頭。 */
export const STATUS_NEIGHBORS_KEY = byStatus(IMAGE_NEIGHBORS_QUERY_KEY);

/** 状態の変更で画像が加わったり外れたりする一覧と前後の行き先を取り直す。 */
export const refreshStatusFilters = async (
  refresh: ReturnType<typeof useApiCache>["refresh"],
): Promise<void> => {
  await Promise.all([
    refresh(STATUS_IMAGES_KEY, "active"),
    refresh(byStatus([...IMAGE_PICKER_KEY, "filtered"]), "active"),
    refresh(STATUS_NEIGHBORS_KEY, "active"),
  ]);
};

/** 一覧に出す、1つの画像。 */
export type ImageSummary =
  ApiOutputs["admin"]["images"]["list"]["images"][number];

/** 画像の一覧を一度に読む枚数。 */
export const IMAGE_PAGE_SIZE = 50;

/** 画像の一覧の1ページを読む。 */
export const loadImagesPage = (
  api: ApiClient,
  input: ApiInputs["admin"]["images"]["list"],
) => api.admin.images.list({ limit: IMAGE_PAGE_SIZE, ...input });

/** 読み込んだページの画像を更新し、削除済みなら一覧から外す。 */
export const updateImagePage =
  (id: string, update?: (image: ImageSummary) => ImageSummary) =>
  (page: ApiOutputs["admin"]["images"]["list"]): typeof page => {
    if (!page.images.some((image) => image.id === id)) return page;

    const images =
      update === undefined
        ? page.images.filter((image) => image.id !== id)
        : page.images.map((image) => (image.id === id ? update(image) : image));

    return { ...page, images };
  };

/** 送ったファイルから作った画像を、一覧の最初のページに、新しく足した順を保って足す。 */
export const prependImage =
  (image: ImageSummary) =>
  (page: ApiOutputs["admin"]["images"]["list"], index: number): typeof page => {
    if (index !== 0 || page.images.some(({ id }) => id === image.id)) {
      return page;
    }

    const at = page.images.findIndex(({ id }) => id < image.id);

    return {
      ...page,
      images: page.images.toSpliced(at < 0 ? page.images.length : at, 0, image),
    };
  };

/** 読み込んだ変換中の画像のうち、いちばん先に受け取った画像の ID を返す。 */
export const findNextConverting = (
  pages: readonly Record<
    "images",
    readonly Pick<ImageSummary, "id" | "status">[]
  >[],
): string | null => {
  const ids = pages.flatMap(({ images }) =>
    images.flatMap(({ id, status }) => (status === "processing" ? [id] : [])),
  );

  return ids.toSorted().at(0) ?? null;
};

/** 取り直した変換中の画像の結果から、読み込んだ一覧のその画像を書き換える関数を作る。 */
export const settleListedImage = (id: string, loaded: LoadedImage) => {
  if (loaded._tag === "Failed") return updateImagePage(id);

  const { status, publishedAt, deliveryImages } = loaded.data;

  return status === "processing"
    ? undefined
    : updateImagePage(id, (listed) =>
        listed.status === "processing"
          ? { ...listed, status, publishedAt, deliveryImages }
          : listed,
      );
};

/** 読んだ画像と、その結果。 */
type SettledImage = {
  /** 画像の ID。 */
  readonly id: string;
  /** 画像を読んだ結果。 */
  readonly loaded: LoadedImage;
  /** 変換中の画像を取り直したか。 */
  readonly polling?: boolean;
};

/** 画像を読んだ結果を、読み込んだ一覧と、画像を選ぶ Dialog の一覧に当てる。 */
export const settleImageLists = async (
  {
    updatePages,
    refresh,
  }: Pick<ReturnType<typeof useApiCache>, "updatePages" | "refresh">,
  { id, loaded, polling = false }: SettledImage,
): Promise<void> => {
  const settle = settleListedImage(id, loaded);

  if (settle === undefined) return;

  let changed = polling;

  const apply = (page: ApiOutputs["admin"]["images"]["list"]) => {
    if (
      page.images.some(
        (image) => image.id === id && image.status === "processing",
      )
    ) {
      changed = true;
    }

    return settle(page);
  };

  await Promise.all([
    refresh(IMAGE_COUNTS_KEY, "active"),
    updatePages({ prefix: IMAGES_QUERY_KEY }, apply),
    updatePages({ prefix: IMAGE_PICKER_KEY }, apply),
  ]);

  if (changed) await refreshStatusFilters(refresh);
};

/** 画像の集計とその条件。 */
export type CountedImages = {
  /** 一覧の条件と並び順。 */
  filter: ImageListOptions;
  /** 条件ごとの枚数。 */
  counts: ApiOutputs["admin"]["images"]["counts"];
};

/** 選んだ条件で集計した枚数と一覧の枚数を照合する。 */
export const refreshMismatchedImages = (
  { refreshPagesIf }: ReturnType<typeof useApiCache>,
  { filter: options, counts }: CountedImages,
): void => {
  if (options.statuses?.includes("processing") !== false) return;

  const expected = counts[options.match ?? "any"];

  for (const key of [imagesListKey(options), imagePickerKey(options)]) {
    void refreshPagesIf<ApiOutputs["admin"]["images"]["list"]>(
      key,
      (pages, last) =>
        last.nextCursor === null &&
        pages.reduce((sum, page) => sum + page.images.length, 0) !== expected,
    );
  }
};
