import { Dexie, type DexieOptions } from "dexie";

const NAME = "analemma-admin";

const TABLES = { articleBackups: "key" } as const;

/** ブラウザの中の DB。 */
export type LocalDatabase = Dexie;

/** ブラウザの中の DB の表の名前。 */
export type LocalTableName = keyof typeof TABLES;

/** DB を開くときに差し替える IndexedDB の実装。 */
export type LocalDatabaseOptions = Pick<
  DexieOptions,
  "indexedDB" | "IDBKeyRange"
>;

/** ブラウザの中の DB を、表とバージョンを宣言して開く。 */
export const openLocalDatabase = (
  options: LocalDatabaseOptions = {},
): LocalDatabase => {
  const db = new Dexie(NAME, options);

  db.version(1).stores(TABLES);

  return db;
};
