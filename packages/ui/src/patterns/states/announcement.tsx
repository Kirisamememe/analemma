import type { ReactNode } from "react";

/** スクリーンリーダーにだけ伝える通知に渡す値。 */
type Props = {
  /** 伝える文言(無ければ何も伝えない)。 */
  children: ReactNode;
  /** 何回目の通知か(同じ文言を続けて伝えるときに替える)。 */
  revision?: number;
};

/** 画面には出さず、変わるたびにスクリーンリーダーに伝える通知。 */
export const Announcement = ({ children, revision = 0 }: Props): ReactNode => (
  <output className="sr-only">
    <span key={revision}>{children}</span>
  </output>
);
