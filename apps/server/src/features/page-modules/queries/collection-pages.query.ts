import { and, asc, eq, sql } from "drizzle-orm";

import { pageModuleContent } from "@analemma/contract";

import { kind } from "@/db/schema/kind";
import { pageModule } from "@/db/schema/page-module";
import { collectContentReferences } from "@/features/kinds/content-references";
import { readKindFields } from "@/features/kinds/read-kind-fields";
import { matchPublished } from "@/features/page-modules/queries/page-modules.query";
import type { DatabaseExecutor } from "@/platform/database";

/** 記事コレクションの条件に固定タグを使っているページモジュール。 */
export type CollectionPage = {
  /** 種類の名前。 */
  readonly kind: string;
  /** slug。 */
  readonly slug: string;
  /** 条件に使っているタグの ID(小文字・重複無し)。 */
  readonly tagIds: readonly string[];
};

const hasCollectionField = sql`jsonb_path_exists(${kind.fields}, '$.**.type ? (@ == "articleCollection")')`;

/** 公開しているページモジュールのうち、記事コレクションの条件を持つものを、作った順に並べる。 */
export const listPublishedCollectionPages = async (
  db: DatabaseExecutor,
): Promise<CollectionPage[]> => {
  const rows = await db
    .select({
      kind: pageModule.kind,
      slug: pageModule.slug,
      content: pageModule.content,
      fields: kind.fields,
    })
    .from(pageModule)
    .innerJoin(kind, eq(pageModule.kind, kind.name))
    .where(and(hasCollectionField, matchPublished()))
    .orderBy(asc(pageModule.createdAt), asc(pageModule.id));

  return rows.flatMap(({ content, fields, ...page }) => {
    const { collectionTagIds } = collectContentReferences(
      readKindFields(fields),
      pageModuleContent.parse(content),
    );

    return collectionTagIds.length === 0
      ? []
      : [{ ...page, tagIds: collectionTagIds }];
  });
};
