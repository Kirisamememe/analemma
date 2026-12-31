import type { ReactNode } from "react";

import { type ClassName, merge } from "@analemma/ui/merge";

/** サイドバーを除いた本文の幅を、container query の基準にする要素に渡す値。 */
type Props = {
  /** 使う HTML の要素。 */
  as?: "div" | "main";
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** 中身。 */
  children: ReactNode;
};

/** サイドバーを除いた本文エリア（およびページ幅モーダル）の `@container` 基準。 */
export const ContentContainer = ({
  as = "div",
  className,
  children,
}: Props): ReactNode =>
  as === "main" ? (
    <main className={merge("@container", className)}>{children}</main>
  ) : (
    <div className={merge("@container", className)}>{children}</div>
  );
