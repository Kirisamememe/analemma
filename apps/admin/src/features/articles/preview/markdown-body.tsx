import type { ReactNode } from "react";

import {
  type ImageDirectiveOptions,
  imageDirective,
} from "@analemma/directives";
import { type FootnoteLabels, createMarkdown } from "@analemma/markdown-html";

import { toPreviewTree } from "./logic/preview-tree";

import { ArticlePreviewBody } from "@/features/articles/ui/preview/article-preview-body";

/** 記事の本文に渡す値。 */
type Props = {
  /** 本文の文字列。 */
  source: string;
  /** 本文に描く画像の一覧。 */
  images: ImageDirectiveOptions["images"];
  /** 一覧に無い画像の代わりに描く画像。 */
  missing: ImageDirectiveOptions["missing"];
  /** 脚注に付ける文言。 */
  footnotes: FootnoteLabels;
};

/** 公開サイトと同じ変換で、許可した要素だけにした記事の本文。 */
export const MarkdownBody = ({
  source,
  images,
  missing,
  footnotes,
}: Props): ReactNode => {
  const markdown = createMarkdown({
    directives: [imageDirective({ images, missing })],
    footnotes,
  });

  const { tree } = markdown.render(markdown.parse(source));

  return <ArticlePreviewBody tree={toPreviewTree(tree)} />;
};
