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

/** WYSIWYG エディタが、本文に重ねる見た目の1つ。 */
export type Look = HideLook | LineLook | StyleLook;
