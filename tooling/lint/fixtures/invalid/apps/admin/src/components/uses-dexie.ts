import { Dexie } from "dexie";

/** components で Dexie を使う。 */
export const openDatabase = (): Dexie => new Dexie("fixture");
