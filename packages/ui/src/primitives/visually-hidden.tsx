import type { ReactNode } from "react";

/** `VisuallyHidden` に渡す値。 */
type Props = {
  /** 包む要素(fieldset の見出しは legend)。 */
  as?: "span" | "legend";
  /** 読み上げの説明から参照する ID。 */
  id?: string | undefined;
  /** スクリーンリーダーにだけ渡す中身。 */
  children: ReactNode;
};

/** 画面に出さず、スクリーンリーダーにだけ渡す中身。 */
export const VisuallyHidden = ({
  as: Element = "span",
  id,
  children,
}: Props): ReactNode => (
  <Element className="sr-only" id={id}>
    {children}
  </Element>
);
