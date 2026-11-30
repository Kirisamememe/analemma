import type { AttachedTag } from "@/features/images/tags/queries/change-image-tag";

/** タグの編集前後の差と、前の保存の成否が分からなかったタグ。 */
type Selection = {
  /** 入力中のタグ。 */
  readonly selected: readonly AttachedTag[];
  /** 保存できたタグ。 */
  readonly saved: readonly AttachedTag[];
  /** 前に書き換えを試みたタグの ID。 */
  readonly retry: readonly string[];
};

/** 追加時のフォームから変更したタグと、保存したい選択状態。 */
export const uploadTagChanges = ({
  selected,
  saved,
  retry,
}: Selection): ReadonlyMap<string, boolean> => {
  const desired = new Set(selected.map(({ id }) => id));
  const previous = new Set(saved.map(({ id }) => id));
  const changes = new Map<string, boolean>();

  for (const id of new Set([...desired, ...previous])) {
    if (desired.has(id) !== previous.has(id)) changes.set(id, desired.has(id));
  }

  for (const id of retry) changes.set(id, desired.has(id));

  return changes;
};
