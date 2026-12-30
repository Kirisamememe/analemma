import { and, eq, isNotNull, isNull, max, sql } from "drizzle-orm";

import { tag } from "@/db/schema/tag";
import { countCollectionPages } from "@/features/page-modules/queries/collection-pages.query";
import { lockTags } from "@/features/tags/queries/tags.query";
import type { Database, DatabaseExecutor } from "@/platform/database";

/** タグを固定タグの末尾に足す。 */
export const appendPinnedTag = (db: Database, id: string) =>
  db.transaction(async (tx) => {
    await lockTags(tx);

    const [row] = await tx
      .update(tag)
      .set({
        pinnedPosition: sql`(select coalesce(${max(tag.pinnedPosition)}, -1) + 1 from ${tag})`,
      })
      .where(and(eq(tag.id, id), isNull(tag.pinnedPosition)))
      .returning({ id: tag.id });

    return row !== undefined || (await tx.$count(tag, eq(tag.id, id))) > 0;
  });

/** 記事コレクションの条件に使っていない固定タグを、普通のタグに戻す。 */
export const clearPinnedPosition = (db: Database, id: string) =>
  db.transaction(async (tx) => {
    await lockTags(tx);

    const [row] = await tx
      .select({ id: tag.id, pinnedPosition: tag.pinnedPosition })
      .from(tag)
      .where(eq(tag.id, id));

    if (row === undefined) return { _tag: "Missing" } as const;

    if (row.pinnedPosition !== null) {
      const pages = await countCollectionPages(tx);

      if (pages.has(row.id)) return { _tag: "InUse" } as const;

      await tx.update(tag).set({ pinnedPosition: null }).where(eq(tag.id, id));
    }

    return { _tag: "Unpinned" } as const;
  });

/** lockTags 済みの Tx 内で、今の固定タグの ID をすべて読む。 */
export const listPinnedTagIds = async (
  tx: DatabaseExecutor,
): Promise<string[]> => {
  const rows = await tx
    .select({ id: tag.id })
    .from(tag)
    .where(isNotNull(tag.pinnedPosition));

  return rows.map(({ id }) => id);
};

/** lockTags 済みの Tx 内で、固定タグの並びを書き換える。 */
export const updatePinnedOrder = async (
  tx: DatabaseExecutor,
  ordered: readonly string[],
): Promise<void> => {
  if (ordered.length === 0) return;

  await tx.execute(sql`
    update ${tag} set pinned_position = ordered.position - 1
    from jsonb_array_elements_text(${JSON.stringify(ordered)}::text::jsonb) with ordinality as ordered(id, position)
    where ${tag.id} = ordered.id::uuid
  `);
};
