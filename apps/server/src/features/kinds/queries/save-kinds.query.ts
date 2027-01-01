import { sql } from "drizzle-orm";

import type { KindDefinition } from "@analemma/contract";

import { kind } from "@/db/schema/kind";
import type { DatabaseExecutor } from "@/platform/database";

const byName = (left: KindDefinition, right: KindDefinition): number =>
  left.name < right.name ? -1 : Number(left.name > right.name);

/** 新しく作るかもしれない種類と、保存する日時。 */
export type KindInsert = {
  /** 保存する種類の定義。 */
  readonly kinds: readonly KindDefinition[];
  /** 保存する日時。 */
  readonly now: Date;
};

/** まだ無い種類の行を、名前の順に作り、作った種類の名前を返す。 */
export const insertNewKinds = async (
  db: DatabaseExecutor,
  { kinds, now }: KindInsert,
): Promise<ReadonlySet<string>> => {
  if (kinds.length === 0) {
    return new Set();
  }

  const rows = await db
    .insert(kind)
    .values(
      kinds.toSorted(byName).map(({ fields, label, name }) => ({
        name,
        label,
        fields,
        createdAt: now,
        updatedAt: now,
      })),
    )
    .onConflictDoNothing({ target: kind.name })
    .returning({ name: kind.name });

  return new Set(rows.map(({ name }) => name));
};

/** 書き換えた種類の行の名前。 */
type UpdatedKind = {
  /** 種類の名前。 */
  readonly name: string;
};

/** 書き換えるかもしれない種類の定義と、保存する日時。 */
export type KindUpdate = {
  /** 保存する種類の定義。 */
  readonly kinds: readonly KindDefinition[];
  /** 保存する日時。 */
  readonly now: Date;
};

/** ラベルかフィールドが変わった種類の行だけを1文で書き換え、書き換えた種類の名前を返す。 */
export const updateKinds = async (
  db: DatabaseExecutor,
  { kinds, now }: KindUpdate,
): Promise<ReadonlySet<string>> => {
  if (kinds.length === 0) {
    return new Set();
  }

  const sent = JSON.stringify(
    kinds.map(({ fields, label, name }) => ({ name, label, fields })),
  );

  const rows = await db.execute<UpdatedKind>(sql`
    update ${kind}
    set label = sent.label, fields = sent.fields, updated_at = ${now}
    from jsonb_to_recordset(${sent}::text::jsonb)
      as sent(name text, label text, fields jsonb)
    where ${kind.name} = sent.name
      and (${kind.label} <> sent.label or ${kind.fields} <> sent.fields)
    returning ${kind.name}
  `);

  return new Set(rows.map(({ name }) => name));
};
