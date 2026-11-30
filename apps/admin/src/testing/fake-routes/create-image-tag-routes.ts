import type { FakeImage } from "./create-image-routes";

import type {
  FakeRoutes,
  FakeInput,
  FakeOutput,
} from "@/testing/create-fake-api";

/** テストや story の画像に割り当てるタグ。 */
export type TagSeed = FakeOutput<"admin/tags/create">;

type Library = {
  /** ライブラリに現在ある画像。 */
  readonly images: () => readonly FakeImage[];
  /** タグ編集後の画像を反映する操作。 */
  readonly update: (apply: (photo: FakeImage) => FakeImage) => void;
};

/** 管理用のタグと画像への割り当てを保持する、テストと story 用の応答。 */
export const createImageTagRoutes = (
  initialTags: readonly TagSeed[],
  library: Library,
) => {
  const tags = new Map(
    [
      ...initialTags,
      ...library.images().flatMap(({ tags: assigned }) => assigned),
    ].map((tag) => [tag.id, tag]),
  ); // 作った順

  let pinned: readonly string[] = [];

  const usedBy = (tagId: string) =>
    library
      .images()
      .filter((photo) => photo.tags.some(({ id }) => id === tagId));

  const ordered = () =>
    [...tags.values()]
      .map((tag, created) => ({
        tag,
        created,
        pin: pinned.indexOf(tag.id),
        count: usedBy(tag.id).length,
      }))
      .toSorted(
        (a, b) =>
          Number(b.pin >= 0) - Number(a.pin >= 0) ||
          a.pin - b.pin ||
          b.count - a.count ||
          a.created - b.created,
      );

  const sync = () => {
    const order = ordered().map(({ tag }) => tag);

    library.update((photo) => ({
      ...photo,
      tags: order.filter((tag) => photo.tags.some(({ id }) => id === tag.id)),
    }));
  };

  sync();

  const assign =
    (adding: boolean) =>
    ({ id, tagId }: FakeInput<"admin/images/addTag">) => {
      const tag = tags.get(tagId);

      if (!tag || !library.images().some((photo) => photo.id === id)) {
        return { error: "NOT_FOUND" } as const;
      }

      library.update((photo) =>
        photo.id === id
          ? {
              ...photo,
              tags: [
                ...photo.tags.filter((assigned) => assigned.id !== tagId),
                ...(adding ? [tag] : []),
              ],
            }
          : photo,
      );
      sync();

      return { output: undefined };
    };

  const routes = {
    "admin/tags/list": () => ({
      output: {
        tags: ordered().map(({ tag, pin, count }) => ({
          id: tag.id,
          name: tag.name,
          pinned: pin >= 0,
          imageCount: count,
          thumbnailUrls: usedBy(tag.id)
            .flatMap((photo) =>
              photo.deliveryImages.slice(0, 1).map((item) => item.url),
            )
            .slice(0, 2),
        })),
      },
    }),
    "admin/tags/create": ({ name }) => {
      if ([...tags.values()].some((tag) => name === tag.name)) {
        return { error: "NAME_TAKEN" };
      }

      const tag = { id: crypto.randomUUID(), name };
      tags.set(tag.id, tag);

      return { output: tag };
    },
    "admin/tags/rename": ({ id, name }) => {
      if (!tags.has(id)) return { error: "NOT_FOUND" };

      if (
        [...tags.values()].some((tag) => tag.name === name && tag.id !== id)
      ) {
        return { error: "NAME_TAKEN" };
      }

      const tag = { id, name };
      tags.set(id, tag);
      sync();

      return { output: tag };
    },
    "admin/tags/pin": ({ id }) => {
      if (!tags.has(id)) return { error: "NOT_FOUND" };

      if (!pinned.includes(id)) pinned = [...pinned, id];

      sync();

      return { output: undefined };
    },
    "admin/tags/unpin": ({ id }) => {
      if (!tags.has(id)) return { error: "NOT_FOUND" };

      pinned = pinned.filter((other) => other !== id);
      sync();

      return { output: undefined };
    },
    "admin/tags/reorderPinned": ({ tagIds }) => {
      if (
        tagIds.length !== pinned.length ||
        new Set(tagIds).size !== pinned.length ||
        tagIds.some((id) => !pinned.includes(id))
      ) {
        return { error: "ORDER_MISMATCH" };
      }

      pinned = tagIds;
      sync();

      return { output: undefined };
    },
    "admin/tags/delete": ({ id }) => {
      if (!tags.has(id)) return { error: "NOT_FOUND" };

      if (usedBy(id).length > 0) return { error: "TAG_IN_USE" };

      tags.delete(id);
      pinned = pinned.filter((other) => other !== id);

      return { output: undefined };
    },
    "admin/images/addTag": assign(true),
    "admin/images/removeTag": assign(false),
  } satisfies FakeRoutes;

  return { routes, sync };
};
