import { type SQL, and, asc, eq, sql } from "drizzle-orm";

import {
  collectContentReferences,
  pageModuleContent,
} from "@analemma/contract";

import { kind } from "@/db/schema/kind";
import { pageModule } from "@/db/schema/page-module";
import { readKindFields } from "@/features/kinds/read-kind-fields";
import { matchPublished } from "@/features/page-modules/queries/page-modules.query";
import type { DatabaseExecutor } from "@/platform/database";

/** 種類に記事コレクションのフィールドがあるページモジュール。 */
export type CollectionPage = {
  /** 種類の名前。 */
  readonly kind: string;
  /** slug。 */
  readonly slug: string;
  /** 条件に使っているタグの ID(小文字・重複無し)。 */
  readonly tagIds: readonly string[];
};

const hasCollectionField = sql`jsonb_path_exists(${kind.fields}, '$.**.type ? (@ == "articleCollection")')`;

const listCollectionPages = async (
  db: DatabaseExecutor,
  condition?: SQL,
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
    .where(and(hasCollectionField, condition))
    .orderBy(asc(pageModule.createdAt), asc(pageModule.id));

  return rows.map(({ kind: name, slug, content, fields }) => ({
    kind: name,
    slug,
    tagIds: collectContentReferences(
      readKindFields(fields),
      pageModuleContent.parse(content),
    ).collectionTagIds,
  }));
};

/** 公開しているページモジュールのうち、種類に記事コレクションのフィールドがあるものを、作った順に並べる。 */
export const listPublishedCollectionPages = async (
  db: DatabaseExecutor,
): Promise<CollectionPage[]> => listCollectionPages(db, matchPublished());

/** 記事コレクションの条件に使っているタグごとに、非公開を含むページモジュールを数える。 */
export const countCollectionPages = async (
  db: DatabaseExecutor,
): Promise<ReadonlyMap<string, number>> => {
  const counts = new Map<string, number>();

  for (const { tagIds } of await listCollectionPages(db)) {
    for (const id of tagIds) counts.set(id, (counts.get(id) ?? 0) + 1);
  }

  return counts;
};
