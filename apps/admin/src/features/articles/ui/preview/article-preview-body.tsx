import type { ReactNode } from "react";

import { type RenderedMarkdown, toHtml } from "@analemma/markdown-html";

/** 本文に渡す値。 */
type Props = {
  /** 許可した要素だけにした本文の、HTML の構文木。 */
  tree: RenderedMarkdown["tree"];
};

/** 公開サイトと同じ HTML で、1つの記事としてまとめた本文。 */
export const ArticlePreviewBody = ({ tree }: Props): ReactNode => (
  <article dangerouslySetInnerHTML={{ __html: toHtml(tree) }} />
);
