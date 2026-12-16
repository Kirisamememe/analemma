import type { FakeImage } from "./create-image-routes";

import { matchesStatus } from "@/components/images/logic/image-pages";
import type {
  FakeRoutes,
  FakeInput,
  FakeOutput,
} from "@/testing/create-fake-api";

/** テストや story の画像に割り当てるタグ。 */
export type TagSeed = FakeOutput<"admin/tags/create">;

type ImageScope = FakeInput<"admin/tags/list">;

type Library = {
  /** ライブラリに現在ある画像。 */
  readonly images: () => readonly FakeImage[];
  /** タグ編集後の画像を反映する操作。 */
  readonly update: (apply: (image: FakeImage) => FakeImage) => void;
  /** 最初に固定しておくタグの ID の並び。 */
  readonly pinned?: readonly string[];
};

/** 管理用のタグと画像への割り当てを保持する、テストと story 用の応答。 */
export const createTagRoutes = (
  initialTags: readonly TagSeed[],
  library: Library,
) => {
  const tags = new Map(
    [
      ...initialTags,
      ...library.images().flatMap(({ tags: assigned }) => assigned),
    ].map((tag) => [tag.id, tag]),
  ); // 作った順

  let pinned: readonly string[] = (library.pinned ?? []).filter((id) =>
    tags.has(id),
  );

  const usedBy = (tagId: string, scope: ImageScope = {}) =>
    library
      .images()
      .filter(
        (image) =>
          matchesStatus(image, scope) &&
          image.tags.some(({ id }) => id === tagId),
      );

  const ordered = (scope?: ImageScope) =>
    [...tags.values()]
      .map((tag, created) => ({
        tag,
        created,
        pin: pinned.indexOf(tag.id),
        count: usedBy(tag.id, scope).length,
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

    library.update((image) => ({
      ...image,
      tags: order.filter((tag) => image.tags.some(({ id }) => id === tag.id)),
    }));
  };

  sync();

  const assign =
    (adding: boolean) =>
    ({ id, tagId }: FakeInput<"admin/images/addTag">) => {
      const tag = tags.get(tagId);

      if (!tag || !library.images().some((image) => image.id === id)) {
        return { error: "NOT_FOUND" } as const;
      }

      library.update((image) =>
        image.id === id
          ? {
              ...image,
              tags: [
                ...image.tags.filter((assigned) => assigned.id !== tagId),
                ...(adding ? [tag] : []),
              ],
            }
          : image,
      );
      sync();

      return { output: undefined };
    };

  const routes = {
    "admin/tags/list": (scope) => ({
      output: {
        tags: ordered(scope).map(({ tag, pin, count }) => ({
          id: tag.id,
          name: tag.name,
          pinned: pin >= 0,
          imageCount: count,
          thumbnailUrls: usedBy(tag.id, scope)
            .flatMap((image) =>
              image.deliveryImages.slice(0, 1).map((item) => item.url),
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
