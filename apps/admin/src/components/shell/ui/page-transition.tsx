import type { ReactNode } from "react";

import { merge } from "@analemma/ui/merge";

/** 画面の中身が出る動きに渡す値。 */
type Props = {
  /** 画面を見分ける値。 */
  pageKey?: string | undefined;
  /** 中身を、置いた場所の高さいっぱいに広げるか。 */
  fill?: boolean;
  /** 画面の中身。 */
  children: ReactNode;
};

/** 画面の中身を、下から浮かび上がらせて出す。 */
export const PageTransition = ({
  pageKey,
  fill = false,
  children,
}: Props): ReactNode => (
  <div
    className={merge("page-enter-animation", fill && "h-full")}
    key={pageKey}
  >
    {children}
  </div>
);
