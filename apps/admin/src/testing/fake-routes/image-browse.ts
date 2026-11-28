import { readImageCursor } from "@analemma/contract";

import type { FakeImage } from "./create-image-routes";

import type { ApiInputs, ApiOutputs } from "@/api/api-types";

type ImageInputs = ApiInputs["admin"]["images"];
type Options = ImageInputs["counts"];
type Anchor = Pick<FakeImage, "id" | "title">;

const titleOrder = new Intl.Collator("ja", { numeric: true });

const compare =
  (order: ImageInputs["list"]["order"]) => (a: Anchor, b: Anchor) => {
    const title =
      order === "title"
        ? titleOrder.compare(a.title ?? "無題", b.title ?? "無題")
        : 0;

    return title || b.id.localeCompare(a.id);
  };

const matches = (image: FakeImage, { tags, match }: Options) => {
  if (tags === undefined || tags.length === 0) return true;

  if (tags === "untagged") return image.tags.length === 0;

  const has = (id: string) => image.tags.some((tag) => tag.id === id);

  return match === "all"
    ? tags.every((id) => has(id))
    : tags.some((id) => has(id));
};

const ordered = (images: readonly FakeImage[], options: ImageInputs["list"]) =>
  images
    .filter((image) => matches(image, options))
    .toSorted((a, b) => compare(options.order)(a, b));

/** タグ・並び順と cursor に対応する作り物の一覧。 */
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

  const next =
    last && (order === "title" ? `${last.id}:${last.title ?? ""}` : last.id);

  return {
    images: page,
    nextCursor: after.length > limit ? (next ?? null) : null,
  };
};

/** 作り物の一覧の並びで前後の画像を探す。 */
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

/** 作り物の画像全体からタグの一致条件と状態ごとの件数を返す。 */
export const imageCounts = (
  images: readonly FakeImage[],
  options: Options,
): ApiOutputs["admin"]["images"]["counts"] => {
  const counts = { published: 0, unpublished: 0, processing: 0, failed: 0 };

  const statuses = [
    "published",
    "unpublished",
    "processing",
    "failed",
  ] as const;

  for (const image of images.filter((item) => matches(item, options))) {
    const status =
      image.status === "unreadable" || image.status === "interrupted"
        ? "failed"
        : image.status;

    counts[status]++;
  }

  return {
    total: images.length,
    untagged: images.filter((image) => image.tags.length === 0).length,
    any: images.filter((image) => matches(image, { ...options, match: "any" }))
      .length,
    all: images.filter((image) => matches(image, { ...options, match: "all" }))
      .length,
    byStatus: statuses.flatMap((status) =>
      counts[status] > 0 ? [{ status, count: counts[status] }] : [],
    ),
  };
};
