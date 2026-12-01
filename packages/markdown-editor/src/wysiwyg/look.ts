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
};

/** 本文の範囲の代わりに置く部品。 */
export type Widget =
  | {
      /** 部品の種類(箇条書きの記号か、水平線)。 */
      readonly type: "bullet" | "rule";
    }
  | {
      /** 部品の種類(タスクリストのチェックボックス)。 */
      readonly type: "task";
      /** チェックが入っているか。 */
      readonly checked: boolean;
    };

/** 本文の範囲を、部品に置き換える見た目。 */
export type WidgetLook = {
  /** 見た目の種類。 */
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
