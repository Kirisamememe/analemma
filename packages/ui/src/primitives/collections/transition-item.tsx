import type { ReactNode } from "react";

type TransitionItemProps = {
  /** 中身を包む要素。 */
  as?: "div" | "li";
  /** 移動の前後で要素を結び付ける名前。 */
  name: string;
  /** 中身。 */
  children: ReactNode;
};

/** 一覧の間の移動を View Transitions でつなぐ要素。 */
export const TransitionItem = ({
  as: Element = "div",
  name,
  children,
}: TransitionItemProps): ReactNode => (
  <Element
    className="list-move-animation"
    style={{ "--transition-name": name }}
  >
    {children}
  </Element>
);
