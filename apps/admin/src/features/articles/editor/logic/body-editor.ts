import type { HeadingSource } from "@/features/articles/editor/title-sync";

/** 行内の書式。 */
export type InlineFormat = "strong" | "emphasis" | "strikethrough" | "code";

/** 箇条書きの種類。 */
export type ListKind = "bullet" | "ordered" | "task";

/** 見出しの深さ。 */
export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** 本文に差し込むリンク。 */
export type LinkInput = {
  /** リンクの文字。 */
  readonly text: string;
  /** リンク先の URL。 */
  readonly url: string;
};

/** 本文の書式を変え、変更を取り消す操作。 */
export type FormatCommands = {
  /** 選んだ範囲を行内の書式で囲むか、囲まれていれば記号を外す。 */
  readonly toggleFormat: (format: InlineFormat) => void;
  /** 選んだ行を引用にするか、すべてが引用なら1段外す。 */
  readonly toggleQuote: () => void;
  /** 選んだ行を指定した種類の項目にするか、すべてがその項目なら記号を外す。 */
  readonly toggleList: (kind: ListKind) => void;
  /** 選んだ行を、指定した深さの見出しか、段落(null)に変える。 */
  readonly setHeading: (level: HeadingLevel | null) => void;
  /** カーソルのある行か、その行を含むブロックの隣に、ブロックを差し込む。 */
  readonly insertBlock: (block: string) => void;
  /** 選んだ範囲をリンクに置き換える。 */
  readonly insertLink: (input: LinkInput) => void;
  /** 取り消す。 */
  readonly undo: () => void;
  /** やり直す。 */
  readonly redo: () => void;
};

/** 編集の画面が使う、本文のエディタ。 */
export type BodyEditor = HeadingSource &
  FormatCommands & {
    /** 最後に操作したエディタで選んでいる文字を返す。 */
    readonly selectedText: () => string;
    /** 取り消せるかを返す。 */
    readonly canUndo: () => boolean;
    /** やり直せるかを返す。 */
    readonly canRedo: () => boolean;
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
