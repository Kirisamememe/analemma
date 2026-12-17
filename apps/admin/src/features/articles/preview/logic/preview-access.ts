import type { ReactNode } from "react";

import type { ArticleBodyFormat } from "./article-body";

/** 編集の画面に渡す、プレビューの開閉と本文の描き方。 */
export type PreviewAccess = {
  /** プレビューを出しているか。 */
  readonly isOpen: boolean;
  /** プレビューを出す関数。 */
  readonly open: () => void;
  /** プレビューを閉じて、編集の画面に戻る関数。 */
  readonly close: () => void;
  /** 公開できた後に、ほかの画面へ移る関数。 */
  readonly onPublished: () => void;
  /** 編集の画面に戻るリンク。 */
  readonly back: ReactNode;
  /** 本文の形式を知る側の関数。 */
  readonly format: ArticleBodyFormat;
};
