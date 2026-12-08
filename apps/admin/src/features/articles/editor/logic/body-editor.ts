import type { HeadingSource } from "@/features/articles/editor/title-sync";

/** 編集の画面が使う、本文のエディタ。 */
export type BodyEditor = HeadingSource & {
  /** ソースエディタの要素。 */
  readonly source: HTMLElement;
  /** WYSIWYG エディタの要素。 */
  readonly wysiwyg: HTMLElement;
  /** 今の本文を返す。 */
  readonly value: () => string;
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
};

/** 本文のエディタを開く関数(エディタの package は routes/ が渡す)。 */
export type OpenBodyEditor = (options: BodyEditorOptions) => BodyEditor;
