import type { Tag } from "@/queries/tags-query";

/** 送信中の固定・解除・並べ替えの変更。 */
export type PendingTagChange =
  | {
      /** どの変更か。 */
      readonly kind: "pin";
      /** 対象のタグの ID。 */
      readonly id: string;
    }
  | {
      /** どの変更か。 */
      readonly kind: "unpin";
      /** 対象のタグの ID。 */
      readonly id: string;
      /** server が固定を外したか。 */
      readonly isAccepted: boolean;
    }
  | {
      /** どの変更か。 */
      readonly kind: "reorder";
      /** 並べ替えた後の固定タグの ID の並び。 */
      readonly tagIds: readonly string[];
    };

/** 送信中の固定・解除・並べ替えを、一覧の表示に先に反映する。 */
export const applyTagChange = (
  tags: readonly Tag[],
  pending: PendingTagChange | undefined,
): readonly Tag[] => {
  if (pending === undefined) return tags;

  const pinned = tags.filter((tag) => tag.pinned);
  const regular = tags.filter((tag) => !tag.pinned);

  switch (pending.kind) {
    case "pin": {
      const target = regular.find((tag) => tag.id === pending.id);

      if (target === undefined) return tags;

      return [
        ...pinned,
        { ...target, pinned: true },
        ...regular.filter((tag) => tag.id !== pending.id),
      ];
    }

    case "unpin": {
      if (!pending.isAccepted) return tags;

      const target = pinned.find((tag) => tag.id === pending.id);

      if (target === undefined) return tags;

      const nextRegular = [...regular, { ...target, pinned: false }].toSorted(
        (a, b) => b.imageCount - a.imageCount,
      );

      return [...pinned.filter((tag) => tag.id !== pending.id), ...nextRegular];
    }

    case "reorder": {
      const byId = new Map(pinned.map((tag) => [tag.id, tag]));

      const reordered = pending.tagIds.flatMap((id) => {
        const tag = byId.get(id);

        return tag === undefined ? [] : [tag];
      });

      const placed = new Set(reordered.map((tag) => tag.id));
      const remaining = pinned.filter((tag) => !placed.has(tag.id));

      return [...reordered, ...remaining, ...regular];
    }
  }
};

/** タグの行を View Transitions で結び付ける名前。 */
export const tagTransitionName = (id: string): string => `tag-${id}`;
