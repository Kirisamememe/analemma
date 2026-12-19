import { imageIds } from "@analemma/directives";

import { MarkdownBody } from "./markdown-body";

import type { ArticleBodyFormat } from "@/features/articles/preview/logic/article-body";

/** 記事の本文(Markdown と画像の directive)を、プレビューに渡す形式。 */
export const articleBodyFormat: ArticleBodyFormat = {
  imageIds,
  /** 本文を、公開サイトと同じ変換の部品で描く。 */
  render: ({ source, images, missing, footnotes }) => (
    <MarkdownBody
      footnotes={footnotes}
      images={images}
      missing={missing}
      source={source}
    />
  ),
};
