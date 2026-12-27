import { and, asc, eq } from "drizzle-orm";

import { kind } from "@/db/schema/kind";
import { pageModule } from "@/db/schema/page-module";
import {
  type PageModuleSummaryRow,
  matchPublished,
  pageModuleSummaryColumns,
} from "@/features/page-modules/queries/page-modules.query";
import type { DatabaseExecutor } from "@/platform/database";

/** 引くページモジュールの種類と slug。 */
export type PublishedPageModuleKey = {
  /** 種類の名前。 */
  readonly kind: string;
  /** slug。 */
  readonly slug: string;
};

/** 種類と slug で、公開しているページモジュールを引く。 */
export const findPublishedPageModule = async (
  db: DatabaseExecutor,
  key: PublishedPageModuleKey,
) => {
  const [row] = await db
    .select({ page: pageModule, fields: kind.fields })
    .from(pageModule)
    .innerJoin(kind, eq(pageModule.kind, kind.name))
    .where(
      and(
        eq(pageModule.kind, key.kind),
        eq(pageModule.slug, key.slug),
        matchPublished(),
      ),
    );

  return row;
};

/** 公開しているページモジュールを、作った順に並べる。 */
export const listPublishedPageModules = async (
  db: DatabaseExecutor,
  kindName: string | undefined,
): Promise<PageModuleSummaryRow[]> =>
  db
    .select(pageModuleSummaryColumns)
    .from(pageModule)
    .where(
      kindName === undefined
        ? matchPublished()
        : and(matchPublished(), eq(pageModule.kind, kindName)),
    )
    .orderBy(asc(pageModule.createdAt), asc(pageModule.id));
