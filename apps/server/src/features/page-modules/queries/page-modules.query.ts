import { type SQL, asc, eq, isNotNull } from "drizzle-orm";

import { pageModule } from "@/db/schema/page-module";
import type { DatabaseExecutor } from "@/platform/database";

/** ページモジュールの行。 */
export type PageModuleRow = typeof pageModule.$inferSelect;

/** 公開状態を決める、ページモジュールの列。 */
export type PublishState = {
  /** 公開した日時か null。 */
  readonly publishedAt: Date | null;
};

type PublishedState = {
  /** 公開した日時。 */
  readonly publishedAt: Date;
};

/** ページモジュールを、公開サイトに見せてよいかを決める。 */
export const isPublished = <Row extends PublishState>(
  row: Row,
): row is Row & PublishedState => row.publishedAt !== null;

/** 公開サイトに見せてよいページモジュールだけを選ぶ、SQL の条件。 */
export const matchPublished = (): SQL => isNotNull(pageModule.publishedAt);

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
