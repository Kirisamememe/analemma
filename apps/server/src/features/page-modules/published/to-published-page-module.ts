import type {
  ContractOutputs,
  FieldDefinition,
  PageModuleContent,
} from "@analemma/contract";

import {
  type ImageWithDelivery,
  toPublishedImageValue,
  toPublishedImagesById,
} from "@/features/images/to-image";
import { resolveContent } from "@/features/page-modules/published/resolve-content";
import {
  type PageModuleSummaryRow,
  isPublished,
} from "@/features/page-modules/queries/page-modules.query";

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

/** 公開 API の変換に渡す、検査済みのページモジュールと項目の定義。 */
export type ParsedPublishedPageModule = {
  /** 公開しているページモジュールの行。 */
  readonly page: PageModuleSummaryRow;
  /** 検査済みの項目の定義。 */
  readonly fields: readonly FieldDefinition[];
  /** 検査済みの中身。 */
  readonly content: PageModuleContent;
};

/** ページモジュールの項目を公開用の値に置き換えるための行と、配信用の origin。 */
type PageMaterials = {
  /** 配信用の画像と結合した、公開している画像の行。 */
  readonly images: readonly ImageWithDelivery[];
  /** 配信用の画像の URL に使う origin。 */
  readonly origin: string;
};

/** ページモジュールの行と、参照先の画像の行を、公開サイトに返す形にする。 */
export const toPublishedPageModule = (
  { page, fields, content }: ParsedPublishedPageModule,
  { images, origin }: PageMaterials,
): PublishedPageModule => {
  const imageById = toPublishedImagesById(images, origin);

  return {
    ...toPublishedSummary(page),
    content: resolveContent({
      fields,
      content,
      resolvers: {
        image: (id) => toPublishedImageValue(imageById.get(id)),
      },
    }),
  };
};
