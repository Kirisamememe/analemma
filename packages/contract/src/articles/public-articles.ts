import { oc } from "@orpc/contract";
import { z } from "zod";

import {
  imageId,
  publishedImage,
  publishedImageValue,
} from "../images/image-values";
import { publishedMissingImage } from "../images/missing-image";
import { kindName } from "../kinds/kind-definition";
import { pageModuleSlug } from "../page-modules/page-module-values";
import {
  articleBody,
  articleDatetime,
  articleSlug,
  articleSummaryText,
  articleTitle,
} from "./article-values";

/** 公開サイトの一覧に出す、公開している記事の要約。 */
export const publishedArticleSummary = z.object({
  slug: articleSlug,
  title: articleTitle,
  datetime: articleDatetime,
  cover: publishedImageValue
    .nullable()
    .describe(
      "カバーの画像。設定していなければ null、非公開か無ければ available: false。",
    ),
  summary: articleSummaryText
    .nullable()
    .describe("記事の概要。無ければ null。"),
  listedIn: z
    .array(z.object({ kind: kindName, slug: pageModuleSlug }))
    .describe(
      "この記事を載せているページモジュール。記事コレクションの条件がこの記事に合う、公開中のものを、作った順に並べる。",
    ),
});

/** 公開している記事の要約の型。 */
export type PublishedArticleSummary = z.output<typeof publishedArticleSummary>;

const publishedArticle = publishedArticleSummary.extend({
  body: articleBody,
  images: z
    .record(imageId, publishedImage)
    .describe("本文が使っている公開画像の一覧(キーは本文に書いた画像の ID)。"),
  missingImage: publishedMissingImage.describe(
    "本文の画像の ID が images に無いとき、代わりに出す画像。どの記事でも同じ値を返す。",
  ),
  publishedAt: z.iso
    .datetime({ offset: true })
    .describe("最後に公開した日時。"),
  updatedAt: z.iso
    .datetime({ offset: true })
    .describe("記事の内容を最後に変えた日時。"),
});

/** 公開サイトが公開している記事を読む procedure の contract。 */
export const publicArticles = {
  get: oc
    .errors({ NOT_FOUND: { status: 404 } })
    .route({
      method: "GET",
      path: "/articles/{slug}",
      summary: "公開している記事(無ければ NOT_FOUND)",
    })
    .input(z.object({ slug: articleSlug }))
    .output(publishedArticle),
};
