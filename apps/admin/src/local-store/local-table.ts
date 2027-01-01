import type { Table } from "dexie";
import { z } from "zod";

/** テーブルに書いた結果。 */
export type LocalWrite =
  | {
      /** 書けた結果。 */
      readonly _tag: "Saved";
      /** 書いた日時。 */
      readonly savedAt: string;
    }
  | {
      /** 知っている値の後に、ほかのタブが書き換えていて、書かなかった結果。 */
      readonly _tag: "Stale";
    }
  | {
      /** 書けなかった結果。 */
      readonly _tag: "Failed";
    };

/** テーブルから読んだ結果。 */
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

/** テーブルから消した結果。 */
export type LocalRemoval = {
  /** 消せたか(はじめから無いキーも消せたとする)、消せなかったか。 */
  readonly _tag: "Removed" | "Failed";
};

/** テーブルに書く値と、書き手が最後に見た値。 */
export type LocalSave<Value> = {
  /** 書く値。 */
  readonly value: Value;
  /** 書き手が最後に見た値を書いた日時(無いか読めなければ null)。 */
  readonly seen: string | null;
};

/** キーごとに1つの値を読み書きするテーブル。 */
export type LocalTable<Value> = {
  /** テーブルの値が、書き手が最後に見た値のままなら置き換えて書く。 */
  readonly save: (key: string, save: LocalSave<Value>) => Promise<LocalWrite>;
  /** キーの値を読む。 */
  readonly load: (key: string) => Promise<LocalRead<Value>>;
  /** キーの値を消す。 */
  readonly remove: (key: string) => Promise<LocalRemoval>;
  /** テーブルの値が、書き手が最後に見た値のままなら消す。 */
  readonly removeSeen: (
    key: string,
    seen: string | null,
  ) => Promise<LocalRemoval | Readonly<Record<"_tag", "Stale">>>;
};

const storedRow = z.object({
  key: z.string(),
  savedAt: z.string(),
  value: z.unknown(),
});

const FAILED = { _tag: "Failed" } as const;
const STALE = { _tag: "Stale" } as const;
const REMOVED = { _tag: "Removed" } as const;

const savedAfter = (current: LocalRead<unknown>): string => {
  const previous =
    current._tag === "Found" ? Date.parse(current.savedAt) : Number.NaN;

  const now = Date.now();

  return new Date(previous >= now ? previous + 1 : now).toISOString(); // 同じ日時では、前の値を見たタブを断れない
};

/** Dexie のテーブルを、形を確かめて値を読み書きする `LocalTable` にする。 */
export const localTable = <Schema extends z.ZodType>(
  table: Table<unknown, string>,
  schema: Schema,
): LocalTable<z.output<Schema>> => {
  const read = (stored: unknown): LocalRead<z.output<Schema>> => {
    if (stored === undefined) return { _tag: "Missing" };

    const row = storedRow.safeParse(stored);
    const value = schema.safeParse(row.data?.value);

    return row.success && value.success
      ? { _tag: "Found", value: value.data, savedAt: row.data.savedAt }
      : FAILED;
  };

  return {
    save: async (key, { value, seen }) => {
      const parsed = schema.safeParse(value);

      if (!parsed.success) return FAILED;

      try {
        return await table.db.transaction(
          "rw",
          table,
          async (): Promise<LocalWrite> => {
            const current = read(await table.get(key));

            if ((current._tag === "Found" ? current.savedAt : null) !== seen) {
              return STALE;
            }

            const savedAt = savedAfter(current);

            await table.put({ key, savedAt, value: parsed.data });

            return { _tag: "Saved", savedAt };
          },
        );
      } catch {
        return FAILED;
      }
    },
    load: async (key) => {
      try {
        return read(await table.get(key));
      } catch {
        return FAILED;
      }
    },
    remove: async (key) => {
      try {
        await table.delete(key);

        return REMOVED;
      } catch {
        return FAILED;
      }
    },
    removeSeen: async (key, seen) => {
      try {
        return await table.db.transaction("rw", table, async () => {
          const current = read(await table.get(key));

          if (current._tag === "Found" && current.savedAt !== seen) {
            return STALE; // ほかのタブが後から書いた値は残す
          }

          await table.delete(key);

          return REMOVED;
        });
      } catch {
        return FAILED;
      }
    },
  };
};
