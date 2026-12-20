import type { ReactNode } from "react";

import type { BodyImage } from "@/features/articles/body-images/logic/body-image";

/** 脚注に付ける文言。 */
export type FootnoteText = {
  /** 脚注の節の見出し。 */
  readonly heading: string;
  /** 本文へ戻るリンクの、読み上げ用の名前を作る関数。 */
  readonly back: (footnote: number, reference: number) => string;
};

/** 公開サイトと同じ変換で描く本文。 */
export type ArticleBody = {
  /** 本文の文字列。 */
  readonly source: string;
  /** 本文に描く画像の一覧。 */
  readonly images: ReadonlyMap<string, BodyImage>;
  /** 一覧に無い画像の代わりに描く画像。 */
  readonly missing: BodyImage;
  /** 脚注に付ける文言。 */
  readonly footnotes: FootnoteText;
};

/** プレビューに渡す、本文の形式を知る側の関数。 */
export type ArticleBodyFormat = {
  /** 本文が使っている画像の ID を読む関数。 */
  readonly imageIds: (source: string) => readonly string[];
  /** 本文を描く部品を返す関数。 */
  readonly render: (body: ArticleBody) => ReactNode;
};
