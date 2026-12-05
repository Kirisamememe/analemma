import { Dexie } from "dexie";
import type { z } from "zod";

import { type LocalTable, localTable } from "./local-table";

const NAME = "analemma-admin";

const TABLES = { articleBackups: "key" } as const;

/** ブラウザの中の DB の表の名前。 */
export type LocalTableName = keyof typeof TABLES;

/** 開く表の名前と、表に置く値の形。 */
export type LocalTableOptions<Schema> = {
  /** 表の名前。 */
  readonly name: LocalTableName;
  /** 表に置く値の形。 */
  readonly schema: Schema;
};

/** ブラウザの中の DB。 */
export type LocalDatabase = {
  /** 形を確かめて値を読み書きする表を開く。 */
  readonly table: <Schema extends z.ZodType>(
    options: LocalTableOptions<Schema>,
  ) => LocalTable<z.output<Schema>>;
  /** DB を閉じる。 */
  readonly close: () => void;
};

/** DB を開くときに差し替える IndexedDB の実装。 */
export type LocalDatabaseOptions = {
  /** IndexedDB の入口。 */
  readonly indexedDB?: IDBFactory;
  /** キーの範囲を作るクラス。 */
  readonly IDBKeyRange?: typeof IDBKeyRange;
};

/** ブラウザの中の DB を、表とバージョンを宣言して開く。 */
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
