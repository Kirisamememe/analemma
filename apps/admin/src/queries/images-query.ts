import type { ApiClient, ApiInputs, ApiOutputs } from "@/api/api-types";
import type { useApiCache } from "@/api/server-state/server-state";
import { IMAGE_COUNTS_KEY } from "@/queries/image-counts-query";
import type { LoadedImage } from "@/queries/image-query";

/** 画像の一覧の、query のキー。 */
export const IMAGES_QUERY_KEY = ["admin", "images", "list"] as const;

/** 画像を選ぶ Dialog の query のキー。 */
export const IMAGE_PICKER_KEY = ["admin", "images", "picker"] as const;

const FILTERED_PICKER_KEY = [...IMAGE_PICKER_KEY, "filtered"] as const;

const isDefaultList = ({ tags, statuses, order }: ImageListOptions) =>
  tags === undefined && statuses === undefined && order === undefined;

/** 画面が決めておく、一覧と枚数の対象にする画像の範囲。 */
export type ImageScope = Pick<
  ApiInputs["admin"]["images"]["list"],
  "excludesUnpublished"
>;

/** 絞り込み・並び順・範囲に対応する、画像を選ぶ Dialog の query のキー。 */
export const imagePickerKey = (
  options: ImageListOptions,
  { excludesUnpublished = false }: ImageScope = {},
) => {
  if (excludesUnpublished) {
    return [...FILTERED_PICKER_KEY, options, { excludesUnpublished }] as const;
  }

  return isDefaultList(options)
    ? IMAGE_PICKER_KEY
    : ([...FILTERED_PICKER_KEY, options] as const);
};

/** 一覧とビューアの前後移動に渡す絞り込みと並び順。 */
export type ImageListOptions = Pick<
  ApiInputs["admin"]["images"]["list"],
  "tags" | "match" | "statuses" | "order"
>;

/** 絞り込みや並び替えを指定した一覧の query のキーの頭。 */
export const FILTERED_IMAGES_KEY = [...IMAGES_QUERY_KEY, "filtered"] as const;

/** 絞り込みと並び順に対応する一覧の query のキー。 */
export const imagesListKey = (options: ImageListOptions) =>
  isDefaultList(options)
    ? IMAGES_QUERY_KEY
    : ([...FILTERED_IMAGES_KEY, options] as const);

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

    if (
      images.length === page.images.length &&
      images.every((image, index) => image === page.images[index])
    ) {
      return page;
    }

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
};

const refreshImageQueries = (
  refresh: ReturnType<typeof useApiCache>["refresh"],
): Promise<unknown[]> =>
  Promise.all([
    refresh(IMAGE_COUNTS_KEY, "active"),
    refresh(FILTERED_IMAGES_KEY, "active"),
    refresh(FILTERED_PICKER_KEY, "active"),
  ]);

/** 変換を終えた画像の結果を、読み込んだ一覧と、画像を選ぶ Dialog の一覧に当てる。 */
export const settleImageLists = async (
  {
    updatePages,
    refresh,
  }: Pick<ReturnType<typeof useApiCache>, "updatePages" | "refresh">,
  { id, loaded }: SettledImage,
): Promise<void> => {
  const settle = settleListedImage(id, loaded);

  if (settle === undefined) return;

  await Promise.all([
    updatePages({ prefix: IMAGES_QUERY_KEY }, settle),
    updatePages({ prefix: IMAGE_PICKER_KEY }, settle),
  ]);

  await refreshImageQueries(refresh);
};

/** 読んだ画像で変換の終了や削除が分かったときだけ、読み込んだ一覧と集計に当てる。 */
export const syncImageLists = async (
  {
    updatePages,
    refresh,
  }: Pick<ReturnType<typeof useApiCache>, "updatePages" | "refresh">,
  { id, loaded }: SettledImage,
): Promise<void> => {
  const settle = settleListedImage(id, loaded);

  if (settle === undefined) return;

  let changed = loaded._tag === "Failed";

  const apply = (page: ApiOutputs["admin"]["images"]["list"]) => {
    const next = settle(page);

    if (next !== page) changed = true;

    return next;
  };

  await Promise.all([
    updatePages({ prefix: IMAGES_QUERY_KEY }, apply),
    updatePages({ prefix: IMAGE_PICKER_KEY }, apply),
  ]);

  if (changed) await refreshImageQueries(refresh);
};
