import type {
  ContractOutputs,
  FieldDefinition,
  PublishedImageValue,
} from "@analemma/contract";

import type { readPublishedImages } from "@/features/images/published/queries/published-images.query";
import { toPublishedImage } from "@/features/images/to-image";
import {
  type PageModuleContent,
  resolveContentImages,
} from "@/features/page-modules/published/content-images";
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

/** ページモジュールが参照する公開画像の行と配信用の origin。 */
type PageImages = {
  /** 配信用の画像と結合した、公開している画像の行。 */
  readonly images: Awaited<ReturnType<typeof readPublishedImages>>;
  /** 配信用の画像の URL に使う origin。 */
  readonly origin: string;
};

/** ページモジュールの行と画像の行を、公開サイトに返す形にする。 */
export const toPublishedPageModule = (
  { page, fields, content }: ParsedPublishedPageModule,
  { images, origin }: PageImages,
): PublishedPageModule => {
  const imageRows = Map.groupBy(images, ({ image }) => image.id);
  const resolvedById = new Map<string, PublishedImageValue>();

  const resolve = (id: string): PublishedImageValue => {
    const cached = resolvedById.get(id);

    if (cached !== undefined) return cached;

    const image = toPublishedImage(imageRows.get(id) ?? [], origin);

    const value: PublishedImageValue =
      image === undefined ? { available: false } : { available: true, image };

    resolvedById.set(id, value);

    return value;
  };

  return {
    ...toPublishedSummary(page),
    content: resolveContentImages({ fields, content, resolve }),
  };
};
