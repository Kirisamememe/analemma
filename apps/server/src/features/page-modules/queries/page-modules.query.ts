import { eq, asc } from "drizzle-orm";

import { pageModule } from "@/db/schema/page-module";
import type { DatabaseExecutor } from "@/platform/database";

/** ページモジュールの行。 */
export type PageModuleRow = typeof pageModule.$inferSelect;

/** ID でページモジュールの行を引く。 */
export const findPageModule = async (
  db: DatabaseExecutor,
  id: string,
): Promise<PageModuleRow | undefined> => {
  const [row] = await db.select().from(pageModule).where(eq(pageModule.id, id));

  return row;
};

/** 一覧に出す、中身を除いたページモジュールの行。 */
export type PageModuleSummaryRow = Omit<PageModuleRow, "content">;

/** 一覧のために読む、中身を除いたページモジュールの列。 */
export const pageModuleSummaryColumns = {
  id: pageModule.id,
  kind: pageModule.kind,
  slug: pageModule.slug,
  title: pageModule.title,
  publishedAt: pageModule.publishedAt,
  createdAt: pageModule.createdAt,
  updatedAt: pageModule.updatedAt,
};

/** すべてのページモジュールを、中身を除いて、作った順に並べる。 */
export const listPageModules = async (
  db: DatabaseExecutor,
): Promise<PageModuleSummaryRow[]> =>
  db
    .select(pageModuleSummaryColumns)
    .from(pageModule)
    .orderBy(asc(pageModule.createdAt), asc(pageModule.id));
