import type { HeadingSource } from "@/features/articles/editor/title-sync";

/** 編集の画面が使う、本文のエディタ。 */
export type BodyEditor = HeadingSource & {
  /** ソースエディタの要素。 */
  readonly source: HTMLElement;
  /** WYSIWYG エディタの要素。 */
  readonly wysiwyg: HTMLElement;
  /** 今の本文を返す。 */
  readonly value: () => string;
  /** 本文の長さを、本文を文字列にせずに返す。 */
  readonly length: () => number;
  /** ソースエディタの行を折り返すかを切り替える。 */
  readonly setSourceWrapping: (isWrapping: boolean) => void;
  /** 保存した本文を知らせる。 */
  readonly markSaved: (saved: string) => void;
  /** エディタを片付ける。 */
  readonly destroy: () => void;
};

/** 本文のエディタを開くときに渡すもの。 */
export type BodyEditorOptions = {
  /** 最初の本文。 */
  readonly doc: string;
  /** 本文が変わるたびに呼ぶ関数。 */
  readonly onChange: () => void;
  /** 両方のエディタの下の端に重ねて、本文を覆う要素を返す関数。 */
  readonly coveredBottom: () => Element | null;
};

/** 本文のエディタを開く関数(エディタの package は routes/ が渡す)。 */
export type OpenBodyEditor = (options: BodyEditorOptions) => BodyEditor;
