import type { ReactNode, Ref } from "react";

import { merge } from "@analemma/ui/merge";

/** 画像の行に渡す値。 */
type ImageRowsProps = {
  /** 条件に合う画像を読み込んでいるか。 */
  busy?: boolean | undefined;
  /** 一覧のアクセシブルな名前。 */
  label: string;
  /** 一覧の要素。 */
  listRef?: Ref<HTMLUListElement>;
  /** 並べるタイル(`ImageTile`)。 */
  children: ReactNode;
};

/** 画像の縦横比を保ったまま、高さをそろえて行の幅いっぱいに並べる一覧。 */
export const ImageRows = ({
  busy = false,
  label,
  listRef,
  children,
}: ImageRowsProps): ReactNode => (
  <ul
    aria-busy={busy}
    aria-label={label}
    className={merge("flex flex-wrap gap-x-3 gap-y-6", "after:grow-999")}
    ref={listRef}
    role="list"
  >
    {children}
  </ul>
);
