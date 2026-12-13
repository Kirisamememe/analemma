import { asc, eq, inArray } from "drizzle-orm";

import type { FieldDefinition } from "@analemma/contract";

import { kind } from "@/db/schema/kind";
import { readKindFields } from "@/features/kinds/read-kind-fields";
import type { DatabaseExecutor } from "@/platform/database";

/** 種類の行。 */
export type KindRow = typeof kind.$inferSelect;

/** すでにある種類の行のロック(`FOR NO KEY UPDATE`)を、名前の順に取り、その名前を返す。 */
export const lockKinds = async (
  db: DatabaseExecutor,
  names: readonly string[],
): Promise<string[]> => {
  if (names.length === 0) {
    return [];
  }

  const rows = await db
    .select({ name: kind.name })
    .from(kind)
    .where(inArray(kind.name, [...names]))
    .orderBy(asc(kind.name))
    .for("no key update");

  return rows.map(({ name }) => name);
};

/** 種類の行の共有ロック(`FOR SHARE`)を取り、検査した項目の定義を返す。 */
export const lockKindFieldsForShare = async (
  db: DatabaseExecutor,
  name: string,
): Promise<FieldDefinition[] | undefined> => {
  const [row] = await db
    .select({ fields: kind.fields })
    .from(kind)
    .where(eq(kind.name, name))
    .for("share");

  return row === undefined ? undefined : readKindFields(row.fields);
};

/** 名前で種類の行を引く。 */
export const findKind = async (
  db: DatabaseExecutor,
  name: string,
): Promise<KindRow | undefined> => {
  const [row] = await db.select().from(kind).where(eq(kind.name, name));

  return row;
};

/** 一覧に出す、種類の行の列。 */
export type KindSummaryRow = Omit<KindRow, "fields">;

/** 種類を、項目の定義を除いて、名前の順に並べる。 */
export const listKinds = async (
  db: DatabaseExecutor,
): Promise<KindSummaryRow[]> =>
  db
    .select({
      name: kind.name,
      label: kind.label,
      createdAt: kind.createdAt,
      updatedAt: kind.updatedAt,
    })
    .from(kind)
    .orderBy(asc(kind.name));
