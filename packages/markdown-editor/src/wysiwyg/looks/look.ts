/** 本文の範囲に付ける、文字の見た目。 */
export type StyleLook = {
  /** どの見た目か。 */
  readonly kind: "style";
  /** 範囲の始まり。 */
  readonly from: number;
  /** 範囲の終わり。 */
  readonly to: number;
  /** 付ける class。 */
  readonly name: string;
};

/** 本文の範囲を、画面に出さない見た目。 */
export type HideLook = {
  /** どの見た目か。 */
  readonly kind: "hide";
  /** 範囲の始まり。 */
  readonly from: number;
  /** 範囲の終わり。 */
  readonly to: number;
};

/** 行の全体に付ける見た目。 */
export type LineLook = {
  /** どの見た目か。 */
  readonly kind: "line";
  /** 行の始まりの位置。 */
  readonly from: number;
  /** 付ける class。 */
  readonly name: string;
  /** 行に書く、CSS の変数の宣言。 */
  readonly style?: string | undefined;
};

/** 本文の範囲の代わりに置く部品。 */
export type Widget =
  | {
      /** 水平線。 */
      readonly type: "rule";
    }
  | {
      /** 箇条書きの記号。 */
      readonly type: "bullet";
      /** 記号の外側にある引用の数。 */
      readonly quotes: number;
    }
  | {
      /** 番号つきの箇条書きの記号。 */
      readonly type: "number";
      /** 公開時の番号。 */
      readonly number: number;
      /** 番号の外側にある引用の数。 */
      readonly quotes: number;
    }
  | {
      /** どの部品か(タスクリストのチェックボックス)。 */
      readonly type: "task";
      /** チェックが入っているか。 */
      readonly checked: boolean;
    };

/** 本文の範囲を、部品に置き換える見た目。 */
export type WidgetLook = {
  /** どの見た目か。 */
  readonly kind: "widget";
  /** 範囲の始まり。 */
  readonly from: number;
  /** 範囲の終わり。 */
  readonly to: number;
  /** 置く部品。 */
  readonly widget: Widget;
};

/** WYSIWYG エディタが、本文に重ねる見た目の1つ。 */
export type Look = HideLook | LineLook | StyleLook | WidgetLook;
