import type { RequestContext } from "@/context";
import {
  type ListedInByArticle,
  readListedIn,
} from "@/features/articles/published/queries/listed-in.query";
import type { CollectedArticle } from "@/features/articles/published/queries/published-articles.query";
import { readPublishedImages } from "@/features/images/published/queries/published-images.query";
import type { ImageWithDelivery } from "@/features/images/to-image";

/** 中身の ID を公開用の値に置き換えるための行と、配信用の origin。 */
export type PageMaterials = {
  /** 記事コレクションの条件のタグと、集めた記事の組。 */
  readonly collected: readonly CollectedArticle[];
  /** 集めた記事ごとの、その記事が載っている一覧。 */
  readonly listedIn: ListedInByArticle;
  /** 配信用の画像と結合した、公開中の画像の行(記事のカバーを含む)。 */
  readonly images: readonly ImageWithDelivery[];
  /** 配信用の画像の URL に使う origin。 */
  readonly origin: string;
};

/** 置き換える画像の ID と、集めた記事。 */
type Sources = Pick<PageMaterials, "collected"> & {
  /** 画像のフィールドが指す画像の ID。 */
  readonly imageIds: readonly string[];
};

/** 集めた記事が載っている一覧と、記事のカバーを含む画像を、まとめて読む。 */
export const readPageMaterials = async (
  { db, relyingParty }: Pick<RequestContext, "db" | "relyingParty">,
  { imageIds, collected }: Sources,
): Promise<PageMaterials> => {
  const listedIn = await readListedIn(db, [
    ...new Set(collected.map(({ article }) => article.id)),
  ]);

  const ids = [
    ...new Set([
      ...imageIds,
      ...collected.flatMap(({ article }) => article.coverImageId ?? []),
    ]),
  ];

  return {
    collected,
    listedIn,
    images: ids.length === 0 ? [] : await readPublishedImages(db, ids),
    origin: relyingParty.origin,
  };
};
