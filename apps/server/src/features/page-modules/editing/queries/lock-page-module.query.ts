import { eq } from "drizzle-orm";

import { pageModule } from "@/db/schema/page-module";
import type { PageModuleRow } from "@/features/page-modules/queries/page-modules.query";
import type { DatabaseExecutor } from "@/platform/database";

/** 書き換えるページモジュールの行のロックを取り、その行を返す。 */
export const lockPageModule = async (
  db: DatabaseExecutor,
  id: string,
): Promise<PageModuleRow | undefined> => {
  const [row] = await db
    .select()
    .from(pageModule)
    .where(eq(pageModule.id, id))
    .for("update");

  return row;
};
