import { Dexie } from "dexie";

/** 画面のコードで Dexie を使う。 */
export const openDatabase = (): Dexie => new Dexie("fixture");
