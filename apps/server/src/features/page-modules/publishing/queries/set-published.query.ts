import { eq, sql } from "drizzle-orm";

import { pageModule } from "@/db/schema/page-module";
import type { PageModuleRow } from "@/features/page-modules/queries/page-modules.query";
import type { DatabaseExecutor } from "@/platform/database";

/** 公開するか非公開に戻すかと、その日時。 */
export type PublishChange = {
  /** ページモジュールの ID。 */
  readonly id: string;
  /** 公開するなら true、非公開に戻すなら false。 */
  readonly published: boolean;
  /** 操作した日時。 */
  readonly now: Date;
};

/** ページモジュールを公開するか非公開に戻し、書き換えた行を返す。 */
export const setPublished = async (
  db: DatabaseExecutor,
  { id, now, published }: PublishChange,
): Promise<PageModuleRow | undefined> => {
  const [row] = await db
    .update(pageModule)
    .set({
      publishedAt: published
        ? sql`coalesce(${pageModule.publishedAt}, ${now})`
        : null,
    })
    .where(eq(pageModule.id, id))
    .returning();

  return row;
};
