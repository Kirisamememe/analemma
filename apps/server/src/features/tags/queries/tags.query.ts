import { eq, ne, and, notExists, sql } from "drizzle-orm";

import type { ContractInputs } from "@analemma/contract";

import { tag } from "@/db/schema/tag";
import type { Database, DatabaseExecutor } from "@/platform/database";

/** タグの行。 */
export type TagRow = typeof tag.$inferSelect;

const summary = { id: tag.id, name: tag.name };

/** タグのテーブルをロックする。 */
export const lockTags = (db: DatabaseExecutor) =>
  db.execute(sql`lock table ${tag} in share row exclusive mode`);

/** タグの行に FOR KEY SHARE ロックを取り、存在するかを返す。 */
export const lockTagForAssignment = async (
  tx: DatabaseExecutor,
  tagId: string,
): Promise<boolean> => {
  const [existing] = await tx
    .select({ id: tag.id })
    .from(tag)
    .where(eq(tag.id, tagId))
    .for("key share");

  return existing !== undefined;
};

/** 普通のタグを作る。 */
export const insertTag = (db: Database, name: string) =>
  db.transaction(async (tx) => {
    await lockTags(tx);

    const [row] = await tx
      .insert(tag)
      .values({ name })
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
    await lockTags(tx);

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
