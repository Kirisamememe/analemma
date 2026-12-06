import type { ReactNode } from "react";

import { Cluster } from "@analemma/ui/layout";

/** 画像を見る画面の真ん中に置く知らせに渡す値。 */
type ViewerMessageProps = {
  /** 知らせ(読み込み中・読み込めなかった欄など)。 */
  children: ReactNode;
};

/** 画像の代わりに、画面の真ん中に知らせを置く。 */
export const ViewerMessage = ({ children }: ViewerMessageProps): ReactNode => (
  <Cluster className="grow p-6" gap={0} justify="center" wrap={false}>
    {children}
  </Cluster>
);
