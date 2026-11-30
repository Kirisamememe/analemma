import { asc, inArray } from "drizzle-orm";

import { pageModule } from "@/db/schema/page-module";
import type { DatabaseExecutor } from "@/platform/database";

/** 定義を確かめ直す、ページモジュールの中身。 */
export type KindPage = {
  /** ページモジュールの ID。 */
  readonly id: string;
  /** ページモジュールの種類の名前。 */
  readonly kind: string;
  /** ページモジュールの slug。 */
  readonly slug: string;
  /** ページモジュールのタイトル。 */
  readonly title: string;
  /** ページモジュールの中身。 */
  readonly content: unknown;
};

/** 種類ごとに、その種類のページモジュールを並べる。 */
export const listKindPages = async (
  db: DatabaseExecutor,
  kinds: readonly string[],
): Promise<KindPage[]> => {
  if (kinds.length === 0) {
    return [];
  }

  return db
    .select({
      id: pageModule.id,
      kind: pageModule.kind,
      slug: pageModule.slug,
      title: pageModule.title,
      content: pageModule.content,
    })
    .from(pageModule)
    .where(inArray(pageModule.kind, [...kinds]))
    .orderBy(
      asc(pageModule.kind),
      asc(pageModule.createdAt),
      asc(pageModule.id),
    );
};
