import type { ReactNode } from "react";

/** 本文の枠に渡す値。 */
type Props = {
  /** 公開サイトと同じ変換で描いた本文。 */
  children: ReactNode;
};

/** プレビューの中で、1つの記事としてまとめた本文。 */
export const ArticlePreviewBody = ({ children }: Props): ReactNode => (
  <article>{children}</article>
);
