import type { ImageListOptions } from "@/queries/images-query";

const sameTags = (
  left: ImageListOptions["tags"],
  right: ImageListOptions["tags"],
): boolean => {
  if (left === right) return true;

  if (!Array.isArray(left) || !Array.isArray(right)) return false;

  return (
    left.length === right.length &&
    left.every((id, index) => id === right[index])
  );
};

const isSameImageFilter = (
  left: ImageListOptions,
  right: ImageListOptions,
): boolean =>
  left.order === right.order &&
  left.match === right.match &&
  sameTags(left.tags, right.tags);

/** 絞り込みと並び順を正規化する。 */
export const normalizeImageFilter = (
  next: ImageListOptions,
): ImageListOptions => {
  const tags =
    next.tags === "untagged"
      ? "untagged"
      : next.tags === undefined
        ? undefined
        : [...new Set(next.tags.map((id) => id.toLowerCase()))].toSorted();

  const hasTags =
    tags === "untagged" || (tags !== undefined && tags.length > 0);

  return {
    ...(hasTags && { tags }),
    ...(tags !== "untagged" && next.match === "all" && { match: "all" }),
    ...(next.order === "title" && { order: "title" }),
  };
};

/** 現在の条件に更新を当て、変化が無ければ同じ参照を返す。 */
export const updateImageFilter = (
  current: ImageListOptions,
  update: (current: ImageListOptions) => ImageListOptions,
): ImageListOptions => {
  const next = normalizeImageFilter(update(current));

  return isSameImageFilter(current, next) ? current : next;
};

/** 並び順を保ったままタグの絞り込みと一致条件を解除する。 */
export const clearImageFilter = (current: ImageListOptions): ImageListOptions =>
  updateImageFilter(current, ({ order }) => ({ order }));
