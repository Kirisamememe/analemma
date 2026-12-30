import {
  type TagMaterial,
  tagMaterial,
  type TagUsage,
} from "@analemma/contract";

import { sortTags } from "@/components/tags/logic/sort-tags";
import type {
  FakeInput,
  FakeOutput,
  FakeRoutes,
} from "@/testing/create-fake-api";

/** テストや story の素材に割り当てるタグ。 */
export type TagSeed = FakeOutput<"admin/tags/create">;

/** 作り物の server に置くタグと、タグを使うもの。 */
export type FakeTagState = {
  /** 作った順のタグ。 */
  readonly tags: readonly TagSeed[];
  /** 最初に固定しておくタグの ID の並び。 */
  readonly pinned?: readonly string[];
  /** タグを使うものの種類ごとに、1件ずつが使うタグの ID を返す関数。 */
  readonly uses: Partial<
    Record<keyof TagUsage, () => readonly (readonly string[])[]>
  >;
  /** タグの名前・固定・並びが変わった後に呼ぶ関数。 */
  readonly onChange?: () => void;
};

type FakeScope = FakeInput<"admin/tags/list">["scope"];

/** タグの procedure を、状態ごと真似る作り物の server の応答を作る。 */
export const createTagRoutes = ({
  tags: seeds,
  pinned: initial = [],
  uses,
  onChange,
}: FakeTagState) => {
  const tags = new Map(seeds.map((tag) => [tag.id, tag]));
  let pinned = initial.filter((id) => tags.has(id));
  let created = 0;

  const countIn = (kind: keyof TagUsage, id: string): number =>
    (uses[kind]?.() ?? []).filter((ids) => ids.includes(id)).length;

  const usageOf = (id: string): TagUsage => ({
    images: countIn("images", id),
    articles: countIn("articles", id),
    pageModules: countIn("pageModules", id),
  });

  const countOf = (scope: FakeScope, id: string): number =>
    (scope === "all" ? tagMaterial.options : [scope]).reduce(
      (total, material) => total + countIn(material, id),
      0,
    );

  const ordered = (scope: FakeScope) => {
    const first = pinned.flatMap((id) => tags.get(id) ?? []);

    return sortTags(
      [...new Set([...first, ...tags.values()])].map((tag) => ({
        ...tag,
        pinned: pinned.includes(tag.id),
      })),
      ({ id }) => countOf(scope, id),
    );
  };

  const routes = {
    "admin/tags/list": ({ scope }) => ({
      output:
        scope === "all"
          ? {
              scope,
              tags: ordered(scope).map((tag) => ({
                ...tag,
                usage: usageOf(tag.id),
              })),
            }
          : { scope, tags: ordered(scope) },
    }),
    "admin/tags/create": ({ name }) => {
      if ([...tags.values()].some((tag) => name === tag.name)) {
        return { error: "NAME_TAKEN" };
      }

      created += 1;

      const tag = {
        id: `019f0000-0000-7000-8000-${String(created).padStart(12, "0")}`, // 作った順に大きくし、件数が同じタグの並びを本物とそろえる
        name,
      };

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
      onChange?.();

      return { output: tag };
    },
    "admin/tags/pin": ({ id }) => {
      if (!tags.has(id)) return { error: "NOT_FOUND" };

      if (!pinned.includes(id)) pinned = [...pinned, id];

      onChange?.();

      return { output: undefined };
    },
    "admin/tags/unpin": ({ id }) => {
      if (!tags.has(id)) return { error: "NOT_FOUND" };

      if (pinned.includes(id) && countIn("pageModules", id) > 0) {
        return { error: "TAG_IN_USE" };
      }

      pinned = pinned.filter((other) => other !== id);
      onChange?.();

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
      onChange?.();

      return { output: undefined };
    },
    "admin/tags/delete": ({ id }) => {
      if (!tags.has(id)) return { error: "NOT_FOUND" };

      if (Object.values(usageOf(id)).some((count) => count > 0)) {
        return { error: "TAG_IN_USE" };
      }

      tags.delete(id);
      pinned = pinned.filter((other) => other !== id);

      return { output: undefined };
    },
  } satisfies FakeRoutes;

  return {
    routes,
    /** ID のタグを返す。 */
    get: (id: string): TagSeed | undefined => tags.get(id),
    /** 付けたタグを、今の名前で、素材での並び順に並べる。 */
    arrange: (material: TagMaterial, assigned: readonly TagSeed[]): TagSeed[] =>
      ordered(material).flatMap(({ id }) =>
        assigned.some((tag) => tag.id === id) ? (tags.get(id) ?? []) : [],
      ),
  };
};
