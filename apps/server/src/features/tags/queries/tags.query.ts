import { eq, ne, and, max, notExists, sql } from "drizzle-orm";

import type { ContractInputs } from "@analemma/contract";

import { imageTagAssignment } from "@/db/schema/image-tags";
import { tag } from "@/db/schema/tag";
import type { Database, DatabaseExecutor } from "@/platform/database";

const summary = { id: tag.id, name: tag.name };

const lockCatalog = (db: DatabaseExecutor) =>
  db.execute(sql`lock table ${tag} in share row exclusive mode`);

/** 新しいタグを末尾に追加する。 */
export const appendTag = (db: Database, name: string) =>
  db.transaction(async (tx) => {
    await lockCatalog(tx);

    const [row] = await tx
      .insert(tag)
      .values({
        name,
        position: sql`(select coalesce(${max(tag.position)}, -1) + 1 from ${tag})`,
      })
      .onConflictDoNothing({ target: tag.name })
      .returning(summary);

    return row;
  });

/** 同じ名前のタグがなければ名前を変更する。 */
export const changeTagName = (
  db: Database,
  { id, name }: ContractInputs["admin"]["tags"]["rename"],
) =>
  db.transaction(async (tx) => {
    await lockCatalog(tx);

    const duplicate = tx
      .select({ id: tag.id })
      .from(tag)
      .where(and(ne(tag.id, id), eq(tag.name, name)));

    const [row] = await tx
      .update(tag)
      .set({ name })
      .where(and(eq(tag.id, id), notExists(duplicate)))
      .returning(summary);

    if (!row) {
      const exists = await tx.$count(tag, eq(tag.id, id));
      return exists
        ? ({ _tag: "NameTaken" } as const)
        : ({ _tag: "Missing" } as const);
    }

    return { _tag: "Renamed", row } as const;
  });

/** すべてのタグを一度ずつ含む並びを保存する。 */
export const saveTagOrder = (db: Database, requested: readonly string[]) =>
  db.transaction(async (tx) => {
    await lockCatalog(tx);
    const existing = await tx.select({ id: tag.id }).from(tag);
    const ids = new Set(requested.map((id) => id.toLowerCase()));

    if (
      existing.length !== requested.length ||
      !existing.every(({ id }) => ids.has(id))
    ) {
      return false;
    }

    await tx.execute(sql`
      update ${tag} set position = ordered.position - 1
      from jsonb_array_elements_text(${JSON.stringify(requested)}::text::jsonb) with ordinality as ordered(id, position)
      where ${tag.id} = ordered.id::uuid
    `);

    return true;
  });

/** 画像に付いていないタグを消す。 */
export const deleteUnusedTag = (db: Database, id: string) =>
  db.transaction(async (tx) => {
    await lockCatalog(tx);

    const [row] = await tx
      .select({ id: tag.id })
      .from(tag)
      .where(eq(tag.id, id))
      .for("update");

    if (!row) return { _tag: "Missing" } as const;

    const [assignment] = await tx
      .select({ id: imageTagAssignment.imageId })
      .from(imageTagAssignment)
      .where(eq(imageTagAssignment.tagId, id))
      .limit(1);

    if (assignment) return { _tag: "InUse" } as const;

    await tx.delete(tag).where(eq(tag.id, id));

    return { _tag: "Deleted" } as const;
  });
