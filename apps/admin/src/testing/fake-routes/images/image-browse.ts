import {
  imageListStatus,
  readImageCursor,
  writeImageCursor,
} from "@analemma/contract";

import type { FakeImage } from "../create-image-routes";

import type { ApiInputs, ApiOutputs } from "@/api/api-types";
import {
  matchesImageFilter,
  matchesImageTags,
  filterStatus,
} from "@/components/images/logic/image-pages";

type ImageInputs = ApiInputs["admin"]["images"];
type Options = ImageInputs["counts"];
type Anchor = Pick<FakeImage, "id" | "takenAt">;

/** 読むか数える範囲に入る画像だけを返す。 */
export const imagesInScope = (
  images: readonly FakeImage[],
  { publishedOnly = false }: Pick<Options, "publishedOnly"> = {},
): readonly FakeImage[] =>
  publishedOnly
    ? images.filter(({ status }) => status === "published")
    : images;

const countByTag = (images: readonly FakeImage[]) => {
  const ids = images.flatMap(({ tags }) => tags.map(({ id }) => id));

  return [...new Set(ids)].toSorted().map((tagId) => ({
    tagId,
    count: ids.filter((id) => id === tagId).length,
  }));
};

const compareTakenAt = (a: string | null, b: string | null): number => {
  if (a === b) return 0;

  if (a === null) return 1;

  if (b === null) return -1;

  return a < b ? 1 : -1;
};

const compare =
  (order: ImageInputs["list"]["order"]) => (a: Anchor, b: Anchor) => {
    const taken = order === "taken" ? compareTakenAt(a.takenAt, b.takenAt) : 0;

    return taken || b.id.localeCompare(a.id);
  };

const ordered = (images: readonly FakeImage[], options: ImageInputs["list"]) =>
  imagesInScope(images, options)
    .filter((image) => matchesImageFilter(image, options))
    .toSorted((a, b) => compare(options.order)(a, b));

/** タグ・状態・並び順と cursor に対応する fake の一覧。 */
export const imagePage = (
  images: readonly FakeImage[],
  input: ImageInputs["list"],
) => {
  const { cursor, order, limit = 50 } = input;
  const anchor = cursor === undefined ? undefined : readImageCursor(cursor);

  const after = ordered(images, input).filter(
    (image) => anchor === undefined || compare(order)(image, anchor) > 0,
  );

  const page = after.slice(0, limit);
  const last = page.at(-1);

  return {
    images: page,
    nextCursor:
      last === undefined || after.length <= limit
        ? null
        : writeImageCursor(last, order),
  };
};

/** fake の一覧の並びで前後の画像を探す。 */
export const browseNeighbors = (
  images: readonly FakeImage[],
  input: ImageInputs["browseNeighbors"],
) => {
  const id = input.id.toLowerCase();

  if (!images.some((image) => image.id === id)) {
    return { error: "NOT_FOUND" } as const;
  }

  const list = ordered(images, input);
  const index = list.findIndex((image) => image.id === id);

  return {
    output: {
      previous: list[index - 1]?.id ?? null,
      next: index < 0 ? null : (list[index + 1]?.id ?? null),
    },
  };
};

/** fake の画像全体からタグの一致条件と状態ごとの件数を返す。 */
export const imageCounts = (
  library: readonly FakeImage[],
  options: Options,
): ApiOutputs["admin"]["images"]["counts"] => {
  const images = imagesInScope(library, options);

  const counts = { published: 0, unpublished: 0, processing: 0, failed: 0 };

  for (const image of images.filter((item) =>
    matchesImageTags(item, options),
  )) {
    counts[filterStatus(image.status)]++;
  }

  return {
    total: images.length,
    byTag: countByTag(images),
    untagged: images.filter((image) => image.tags.length === 0).length,
    any: images.filter((image) =>
      matchesImageFilter(image, { ...options, match: "any" }),
    ).length,
    all: images.filter((image) =>
      matchesImageFilter(image, { ...options, match: "all" }),
    ).length,
    byStatus: imageListStatus.options.flatMap((status) =>
      counts[status] > 0 ? [{ status, count: counts[status] }] : [],
    ),
  };
};
