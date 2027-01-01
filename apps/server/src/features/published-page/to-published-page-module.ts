import {
  type ContractOutputs,
  type FieldDefinition,
  type PageModuleContent,
  type PublishedArticleSummary,
  type PublishedImageValue,
  resolveContent,
} from "@analemma/contract";

import {
  type PageModuleSummaryRow,
  isPublished,
} from "@/features/page-modules/queries/page-modules.query";
import type { PageMaterials } from "@/features/published-page/read-page-materials";
import { toPublishedValues } from "@/features/published-page/to-published-values";

type PublicOutputs = ContractOutputs["public"]["pageModules"];

/** 公開サイトに返す、公開しているページモジュールの一覧の1件。 */
export type PublishedSummary = PublicOutputs["list"]["pageModules"][number];

/** 公開サイトに返す、公開しているページモジュール。 */
export type PublishedPageModule = PublicOutputs["get"];

/** 公開しているページモジュールの行を、一覧の1件の形にする。 */
export const toPublishedSummary = (
  row: PageModuleSummaryRow,
): PublishedSummary => {
  if (!isPublished(row)) {
    throw new Error("公開していないページモジュールを公開 API で返そうとした");
  }

  return {
    kind: row.kind,
    slug: row.slug,
    title: row.title,
    publishedAt: row.publishedAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
};

/** 公開 API の変換に渡す、検査済みのページモジュールとフィールドの定義。 */
export type ParsedPublishedPageModule = {
  /** 公開しているページモジュールの行。 */
  readonly page: PageModuleSummaryRow;
  /** 検査済みのフィールドの定義。 */
  readonly fields: readonly FieldDefinition[];
  /** 検査済みの中身。 */
  readonly content: PageModuleContent;
};

/** ページモジュールの行と、参照先の画像と記事の行を、公開サイトに返す形にする。 */
export const toPublishedPageModule = (
  { page, fields, content }: ParsedPublishedPageModule,
  materials: PageMaterials,
): PublishedPageModule => ({
  ...toPublishedSummary(page),
  content: resolveContent<PublishedImageValue | PublishedArticleSummary[]>({
    fields,
    content,
    resolvers: toPublishedValues(materials),
  }),
});
