/** 広い画面でだけ描く要素が描かれているときの、`useIsDisplayed` の値。 */
export const WIDE_LAYOUT = {
  /** 要素を監視しない ref callback。 */
  attach: () => undefined,
  /** 描かれているか。 */
  isDisplayed: true,
};
