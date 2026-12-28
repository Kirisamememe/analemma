import {
  type PublishedArticleSummary,
  publishedImageValue,
} from "@analemma/contract";

import type { FakeRoutes } from "@/testing/create-fake-api";
import type { FakeImage } from "@/testing/fake-routes/create-image-routes";

const ORIGIN = "https://cms.example.com";

/** 作り物の server が、公開サイトに渡す値の元にするもの。 */
type Sources = {
  /** 画像ライブラリの画像。 */
  readonly images: readonly FakeImage[];
  /** タグの ID ごとの、新しい順の記事。 */
  readonly collections?: Readonly<
    Record<string, readonly PublishedArticleSummary[]>
  >;
};

/** 管理用の画像を、公開サイトが受け取る画像の項目の値にする。 */
export const toFakePublishedImage = (image: FakeImage | undefined) =>
  publishedImageValue.parse(
    image?.status === "published"
      ? {
          available: true,
          image: {
            ...image,
            deliveryImages: image.deliveryImages.map(
              ({ url, width, height }) => ({
                url: new URL(url, ORIGIN).href,
                width,
                height,
              }),
            ),
          },
        }
      : { available: false },
  );

/** 中身が指す画像と記事を、公開サイトが受け取る値で返す server の応答。 */
export const createPublishedValuesRoute = ({
  images,
  collections = {},
}: Sources): Pick<FakeRoutes, "admin/pageModules/publishedValues"> => ({
  "admin/pageModules/publishedValues": ({ imageIds, tagIds }) => ({
    output: {
      images: Object.fromEntries(
        imageIds.map((id) => [
          id,
          toFakePublishedImage(images.find((image) => image.id === id)),
        ]),
      ),
      collections: Object.fromEntries(
        tagIds.map((id) => {
          const articles = collections[id] ?? [];

          return [
            id,
            { articles: articles.slice(0, 3), total: articles.length },
          ];
        }),
      ),
    },
  }),
});
