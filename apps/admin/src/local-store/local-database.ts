import { Dexie } from "dexie";
import type { z } from "zod";

import { type LocalTable, localTable } from "./local-table";

const NAME = "analemma-admin";

const TABLES = { articleBackups: "key" } as const;

/** IndexedDB のテーブルの名前。 */
export type LocalTableName = keyof typeof TABLES;

/** 開くテーブルの名前と、テーブルに置く値の形。 */
export type LocalTableOptions<Schema> = {
  /** テーブルの名前。 */
  readonly name: LocalTableName;
  /** テーブルに置く値の形。 */
  readonly schema: Schema;
};

/** IndexedDB の DB。 */
export type LocalDatabase = {
  /** 形を確かめて値を読み書きするテーブルを開く。 */
  readonly table: <Schema extends z.ZodType>(
    options: LocalTableOptions<Schema>,
  ) => LocalTable<z.output<Schema>>;
  /** DB を閉じる。 */
  readonly close: () => void;
};

/** DB を開くときに差し替える IndexedDB の実装。 */
export type LocalDatabaseOptions = {
  /** DB を開く `IDBFactory`。 */
  readonly indexedDB?: IDBFactory;
  /** キーの範囲を作るクラス。 */
  readonly IDBKeyRange?: typeof IDBKeyRange;
};

/** IndexedDB の DB を、テーブルとバージョンを宣言して開く。 */
export const openLocalDatabase = (
  options: LocalDatabaseOptions = {},
): LocalDatabase => {
  const db = new Dexie(NAME, options);

  db.version(1).stores(TABLES);

  return {
    table: ({ name, schema }) => localTable(db.table(name), schema),
    close: () => {
      db.close();
    },
  };
};
