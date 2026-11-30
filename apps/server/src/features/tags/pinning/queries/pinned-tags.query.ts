import { and, eq, isNotNull, isNull, max, sql } from "drizzle-orm";

import { tag } from "@/db/schema/tag";
import { isPinnedOrder } from "@/features/tags/pinning/is-pinned-order";
import { lockTags } from "@/features/tags/queries/tags.query";
import type { Database } from "@/platform/database";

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

/** 固定タグを普通のタグに戻す。 */
export const clearPinnedPosition = (db: Database, id: string) =>
  db.transaction(async (tx) => {
    await lockTags(tx);

    const [row] = await tx
      .update(tag)
      .set({ pinnedPosition: null })
      .where(eq(tag.id, id))
      .returning({ id: tag.id });

    return row !== undefined;
  });

/** 固定タグの並びを保存する。 */
export const savePinnedOrder = (db: Database, requested: readonly string[]) =>
  db.transaction(async (tx) => {
    await lockTags(tx);

    const pinned = await tx
      .select({ id: tag.id })
      .from(tag)
      .where(isNotNull(tag.pinnedPosition));

    if (
      !isPinnedOrder(
        pinned.map(({ id }) => id),
        requested,
      )
    ) {
      return false;
    }

    await tx.execute(sql`
      update ${tag} set pinned_position = ordered.position - 1
      from jsonb_array_elements_text(${JSON.stringify(requested)}::text::jsonb) with ordinality as ordered(id, position)
      where ${tag.id} = ordered.id::uuid
    `);

    return true;
  });
