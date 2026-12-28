import type { ContractOutputs } from "@analemma/contract";

import type { KindRow } from "@/features/kinds/queries/kinds.query";
import { readKindFields } from "@/features/kinds/read-kind-fields";

/** 管理画面に返す、種類の定義。 */
export type KindDetail = ContractOutputs["admin"]["kinds"]["get"];

/** 種類の行を、管理画面が読む定義の形にする。 */
export const toKindDetail = (row: KindRow): KindDetail => ({
  name: row.name,
  label: row.label,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
  fields: readKindFields(row.fields),
});
