import { eq } from "drizzle-orm";

import { pageModule } from "@/db/schema/page-module";
import type { DatabaseExecutor } from "@/platform/database";

/** ページモジュールの行を削除し、削除できたかを返す。 */
export const deletePageModule = async (
  db: DatabaseExecutor,
  id: string,
): Promise<boolean> => {
  const rows = await db
    .delete(pageModule)
    .where(eq(pageModule.id, id))
    .returning({ id: pageModule.id });

  return rows.length > 0;
};
