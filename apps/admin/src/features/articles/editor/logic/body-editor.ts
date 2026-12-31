import type {
  MarkdownEditor,
  MarkdownEditorOptions,
} from "@analemma/markdown-editor";

import type { BodyImage } from "@/features/articles/body-images/logic/body-image";

/** 本文に書いた画像の ID から引ける、描く画像の一覧。 */
export type BodyImageMap = ReadonlyMap<string, BodyImage>;

/** 本文の書式を変え、変更を取り消す操作。 */
export type FormatCommands = Pick<
  MarkdownEditor,
  | "toggleFormat"
  | "toggleQuote"
  | "toggleList"
  | "setHeading"
  | "insertBlock"
  | "insertLink"
  | "undo"
  | "redo"
>;

/** 編集の画面が使う、本文のエディタ(directive の描き方は、画像の一覧から決める)。 */
export type BodyEditor = Omit<MarkdownEditor, "setDirectives"> & {
  /** ID で指定した画像を、キャプションを添えて差し込む。 */
  readonly insertImage: (id: string, caption: string) => void;
  /** 本文に描く画像の一覧を差し替える。 */
  readonly setImages: (images: BodyImageMap) => void;
};

/** 本文のエディタを開くときに渡すもの。 */
export type BodyEditorOptions = Required<
  Pick<MarkdownEditorOptions, "doc" | "onChange" | "coveredBottom">
> & {
  /** 開いたときに描ける、本文の画像の一覧。 */
  readonly images: BodyImageMap;
  /** 一覧に無い画像の所に、読み終わるまで描くプレースホルダー画像。 */
  readonly loadingImage: BodyImage;
  /** 本文に書いてあるのに、一覧に無かった画像の ID を受け取る関数(同じ ID で何度も呼ばれる)。 */
  readonly onMissingImage: (id: string) => void;
};
