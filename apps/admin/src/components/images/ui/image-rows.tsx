import type { ReactNode, Ref } from "react";

import { rows } from "./image-rows-style";

/** 写真の行に渡す値。 */
type ImageRowsProps = {
  /** 条件に合う写真を読み込んでいるか。 */
  busy?: boolean | undefined;
  /** 一覧のアクセシブルな名前。 */
  label: string;
  /** 一覧の要素。 */
  listRef?: Ref<HTMLUListElement>;
  /** 並べるタイル(`ImageTile`)。 */
  children: ReactNode;
};

/** 写真の縦横比を保ったまま、高さをそろえて行の幅いっぱいに並べる一覧。 */
export const ImageRows = ({
  busy = false,
  label,
  listRef,
  children,
}: ImageRowsProps): ReactNode => (
  <ul
    aria-busy={busy}
    aria-label={label}
    className={rows().list()}
    ref={listRef}
    role="list"
  >
    {children}
  </ul>
);
