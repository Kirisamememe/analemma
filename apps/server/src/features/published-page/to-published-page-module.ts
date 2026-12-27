import type {
  ContractOutputs,
  FieldDefinition,
  PageModuleContent,
} from "@analemma/contract";

import type { ListedInByArticle } from "@/features/articles/published/queries/listed-in.query";
import type { CollectedArticle } from "@/features/articles/published/queries/published-articles.query";
import { toPublishedArticleSummary } from "@/features/articles/published/to-published-article";
import {
  type ImageWithDelivery,
  toPublishedImageValue,
  toPublishedImagesById,
} from "@/features/images/to-image";
import {
  type PageModuleSummaryRow,
  isPublished,
} from "@/features/page-modules/queries/page-modules.query";
import { resolveContent } from "@/features/published-page/resolve-content";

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
  /** 記事コレクションの条件のタグと、集めた記事の組。 */
  readonly collected: readonly CollectedArticle[];
  /** 集めた記事の、載っている一覧。 */
  readonly listedIn: ListedInByArticle;
  /** 配信用の画像と結合した、公開している画像の行(記事のカバーを含む)。 */
  readonly images: readonly ImageWithDelivery[];
  /** 配信用の画像の URL に使う origin。 */
  readonly origin: string;
};

/** ページモジュールの行と、参照先の画像と記事の行を、公開サイトに返す形にする。 */
export const toPublishedPageModule = (
  { page, fields, content }: ParsedPublishedPageModule,
  { collected, listedIn, images, origin }: PageMaterials,
): PublishedPageModule => {
  const imageById = toPublishedImagesById(images, origin);

  const collectedByTag = Map.groupBy(collected, ({ tagId }) => tagId);

  return {
    ...toPublishedSummary(page),
    content: resolveContent({
      fields,
      content,
      resolvers: {
        image: (id) => toPublishedImageValue(imageById.get(id)),
        articleCollection: (tagId) =>
          (collectedByTag.get(tagId) ?? []).map(({ article }) =>
            toPublishedArticleSummary(article, { imageById, listedIn }),
          ),
      },
    }),
  };
};
