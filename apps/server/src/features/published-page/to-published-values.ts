import type {
  PublishedArticleSummary,
  PublishedImageValue,
} from "@analemma/contract";

import { toPublishedArticleSummary } from "@/features/articles/published/to-published-article";
import {
  toPublishedImageValue,
  toPublishedImagesById,
} from "@/features/images/to-image";
import type { PageMaterials } from "@/features/published-page/read-page-materials";

/** 中身の ID(小文字)から、公開サイトに返す値を引く関数。 */
export type PublishedValues = {
  /** 画像の ID から、取得できたかを判別できる値を引く。 */
  readonly image: (id: string) => PublishedImageValue;
  /** タグの ID から、そのタグで集めた記事の要約の並びを引く。 */
  readonly articleCollection: (tagId: string) => PublishedArticleSummary[];
};

/** 参照先の画像と記事の行から、公開サイトに返す値を引けるようにする。 */
export const toPublishedValues = ({
  collected,
  listedIn,
  images,
  origin,
}: PageMaterials): PublishedValues => {
  const imageById = toPublishedImagesById(images, origin);
  const collectedByTag = Map.groupBy(collected, ({ tagId }) => tagId);

  return {
    image: (id) => toPublishedImageValue(imageById.get(id)),
    articleCollection: (tagId) =>
      (collectedByTag.get(tagId) ?? []).map(({ article }) =>
        toPublishedArticleSummary(article, { imageById, listedIn }),
      ),
  };
};
