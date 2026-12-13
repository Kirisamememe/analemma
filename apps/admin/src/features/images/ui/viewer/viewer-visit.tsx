import type { ReactNode, Ref } from "react";

/** 画像と前後のリンクを描く範囲に渡す値。 */
type Props = {
  /** 画像と前後のリンクが描かれた範囲。 */
  ref: Ref<HTMLDivElement>;
  /** 画像と情報の欄。 */
  children: ReactNode;
};

/** 画像と前後のリンクを描き終えたことを伝える範囲。 */
export const ViewerVisit = ({ children, ref }: Props): ReactNode => (
  <div className="contents" ref={ref}>
    {children}
  </div>
);
