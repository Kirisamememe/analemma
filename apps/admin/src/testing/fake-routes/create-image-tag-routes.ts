import type { FakeImage } from "./create-image-routes";

import type {
  FakeRoutes,
  FakeInput,
  FakeOutput,
} from "@/testing/create-fake-api";

/** テストや story の画像に割り当てるタグ。 */
export type TagSeed = FakeOutput<"admin/imageTags/create">;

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
  );

  const sync = () => {
    library.update((photo) => ({
      ...photo,
      tags: [...tags.values()].filter((tag) =>
        photo.tags.some(({ id }) => id === tag.id),
      ),
    }));
  };

  sync();

  const usedBy = (tagId: string) =>
    library
      .images()
      .filter((photo) => photo.tags.some(({ id }) => id === tagId));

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
              tags: [...tags.values()].filter((item) =>
                item.id === tagId
                  ? adding
                  : photo.tags.some((assigned) => assigned.id === item.id),
              ),
            }
          : photo,
      );

      return { output: undefined };
    };

  return {
    "admin/imageTags/list": () => ({
      output: {
        tags: [...tags.values()].map((tag) => {
          const used = usedBy(tag.id);
          return {
            id: tag.id,
            name: tag.name,
            imageCount: used.length,
            thumbnailUrls: used
              .flatMap((photo) =>
                photo.deliveryImages.slice(0, 1).map((item) => item.url),
              )
              .slice(0, 2),
          };
        }),
      },
    }),
    "admin/imageTags/create": ({ name }) => {
      if ([...tags.values()].some((tag) => name === tag.name)) {
        return { error: "NAME_TAKEN" };
      }

      const tag = { id: crypto.randomUUID(), name };
      tags.set(tag.id, tag);

      return { output: tag };
    },
    "admin/imageTags/rename": ({ id, name }) => {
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
    "admin/imageTags/reorder": ({ tagIds }) => {
      if (
        tagIds.length !== tags.size ||
        new Set(tagIds).size !== tags.size ||
        tagIds.some((id) => !tags.has(id))
      ) {
        return { error: "ORDER_MISMATCH" };
      }

      for (const id of tagIds) {
        const tag = tags.get(id);

        if (tag) {
          tags.delete(id);
          tags.set(id, tag);
        }
      }

      sync();

      return { output: undefined };
    },
    "admin/imageTags/delete": ({ id }) => {
      if (!tags.has(id)) return { error: "NOT_FOUND" };

      if (usedBy(id).length > 0) return { error: "TAG_IN_USE" };

      tags.delete(id);

      return { output: undefined };
    },
    "admin/images/addTag": assign(true),
    "admin/images/removeTag": assign(false),
  } satisfies FakeRoutes;
};
