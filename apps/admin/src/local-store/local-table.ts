import { z } from "zod";

import type { LocalDatabase, LocalTableName } from "./local-database";

/** 表に書いた結果。 */
export type LocalWrite =
  | {
      /** 書けた結果。 */
      readonly _tag: "Saved";
      /** 書いた日時。 */
      readonly savedAt: string;
    }
  | {
      /** 書けなかった結果。 */
      readonly _tag: "Failed";
    };

/** 表から読んだ結果。 */
export type LocalRead<Value> =
  | {
      /** 見つかった結果。 */
      readonly _tag: "Found";
      /** 読んだ値。 */
      readonly value: Value;
      /** 書いた日時。 */
      readonly savedAt: string;
    }
  | {
      /** まだ無い結果。 */
      readonly _tag: "Missing";
    }
  | {
      /** 読めなかった結果。 */
      readonly _tag: "Failed";
    };

/** キーごとに1つの値を読み書きする表。 */
export type LocalTable<Value> = {
  /** キーの値を、前の値に置き換えて書く。 */
  readonly save: (key: string, value: Value) => Promise<LocalWrite>;
  /** キーの値を読む。 */
  readonly load: (key: string) => Promise<LocalRead<Value>>;
};

type TableOptions<Schema> = {
  /** 表の名前。 */
  readonly name: LocalTableName;
  /** 表に置く値の形。 */
  readonly schema: Schema;
};

const storedRow = z.object({
  key: z.string(),
  savedAt: z.string(),
  value: z.unknown(),
});

const FAILED = { _tag: "Failed" } as const;

/** 形を確かめて値を読み書きする表を作る。 */
export const localTable = <Schema extends z.ZodType>(
  db: LocalDatabase,
  { name, schema }: TableOptions<Schema>,
): LocalTable<z.output<Schema>> => {
  const table = db.table<unknown, string>(name);

  return {
    save: async (key, value) => {
      const parsed = schema.safeParse(value);

      if (!parsed.success) return FAILED;

      const savedAt = new Date().toISOString();

      try {
        await table.put({ key, savedAt, value: parsed.data });

        return { _tag: "Saved", savedAt };
      } catch {
        return FAILED;
      }
    },
    load: async (key) => {
      try {
        const stored = await table.get(key);

        if (stored === undefined) return { _tag: "Missing" };

        const row = storedRow.safeParse(stored);
        const value = schema.safeParse(row.data?.value);

        return row.success && value.success
          ? { _tag: "Found", value: value.data, savedAt: row.data.savedAt }
          : FAILED;
      } catch {
        return FAILED;
      }
    },
  };
};
