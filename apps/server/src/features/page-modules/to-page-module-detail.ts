import { type ContractOutputs, pageModuleContent } from "@analemma/contract";

import { isPublished } from "@/features/page-modules/published/queries/published-page-modules.query";
import type {
  PageModuleRow,
  PageModuleSummaryRow,
} from "@/features/page-modules/queries/page-modules.query";

type PageModuleOutputs = ContractOutputs["admin"]["pageModules"];

/** 管理画面に返す、ページモジュールの一覧の1件。 */
export type PageModuleSummary =
  PageModuleOutputs["list"]["pageModules"][number];

/** 管理画面に返す、中身を含むページモジュール。 */
export type PageModuleDetail = PageModuleOutputs["get"];

/** ページモジュールの行を、一覧の1件の形にする。 */
export const toPageModuleSummary = (
  row: PageModuleSummaryRow,
): PageModuleSummary => ({
  id: row.id,
  kind: row.kind,
  slug: row.slug,
  title: row.title,
  published: isPublished(row),
  publishedAt: row.publishedAt?.toISOString() ?? null,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});

/** ページモジュールの行を、中身を含む形にする。 */
export const toPageModuleDetail = (row: PageModuleRow): PageModuleDetail => ({
  ...toPageModuleSummary(row),
  content: pageModuleContent.parse(row.content),
});
