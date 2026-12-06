import type { ReactNode } from "react";

/** 画面に出さず、読み上げにだけ渡す中身に渡す値。 */
type VisuallyHiddenProps = {
  /** 包む要素(fieldset の見出しは legend)。 */
  as?: "span" | "legend";
  /** 読み上げの説明から参照する ID。 */
  id?: string | undefined;
  /** 読み上げにだけ渡す中身。 */
  children: ReactNode;
};

/** 画面に出さず、読み上げにだけ渡す中身。 */
export const VisuallyHidden = ({
  as: Element = "span",
  id,
  children,
}: VisuallyHiddenProps): ReactNode => (
  <Element className="sr-only" id={id}>
    {children}
  </Element>
);
