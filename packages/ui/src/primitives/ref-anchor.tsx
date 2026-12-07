import type { ReactNode, Ref } from "react";

/** 描画後の DOM 処理をつなぐための非表示の目印に渡す値。 */
type Props = {
  /** DOM 要素の参照。 */
  ref: Ref<HTMLSpanElement>;
};

/** 画面にも読み上げにも出さず、DOM の ref コールバックだけを走らせる目印。 */
export const RefAnchor = ({ ref }: Props): ReactNode => (
  <span aria-hidden="true" hidden ref={ref} />
);
