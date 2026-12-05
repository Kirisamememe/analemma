import { Dexie } from "dexie";

/** local-store で開く DB。 */
export const database = new Dexie("fixture");
