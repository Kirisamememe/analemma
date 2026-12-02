import type { ReactNode } from "react";

import { tv } from "@analemma/ui/tv";

const list = tv({
  base: "flex flex-col",
  variants: {
    card: {
      false: "gap-8 md:gap-4",
      true: "gap-2",
    },
  },
});

type ActionListProps = {
  /** 一覧か、一覧とその先頭の操作を囲む箱か。 */
  as?: "div" | "ul";
  /** 枠付きのカードを並べる一覧か。 */
  card?: boolean;
  /** 並べる行。 */
  children: ReactNode;
};

/** 操作のある行を並べる一覧。 */
export const ActionList = ({
  as: Element = "ul",
  card = false,
  children,
}: ActionListProps): ReactNode => {
  const role = Element === "ul" ? "list" : undefined;

  return (
    <Element className={list({ card })} role={role}>
      {children}
    </Element>
  );
};
