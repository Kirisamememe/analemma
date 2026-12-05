import type { ReactNode } from "react";

import type { Space } from "@analemma/ui/layout/space";
import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";

const stack = tv({
  base: "flex flex-col",
  variants: {
    gap: {
      0: "gap-0",
      0.5: "gap-0.5",
      1: "gap-1",
      1.5: "gap-1.5",
      2: "gap-2",
      3: "gap-3",
      4: "gap-4",
      6: "gap-6",
      8: "gap-8",
      12: "gap-12",
    },
    align: {
      stretch: "items-stretch",
      start: "items-start",
      center: "items-center",
    },
  },
});

/** 縦に並べる箱に渡す値。 */
type StackProps = {
  /** 子の間の空き。 */
  gap?: Space;
  /** 子の横の揃え方。 */
  align?: "stretch" | "start" | "center";
  /** 箱にする要素。 */
  as?:
    | "div"
    | "span"
    | "section"
    | "main"
    | "ul"
    | "ol"
    | "dl"
    | "label"
    | "output";
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** 箱の名前になる見出しの ID。 */
  "aria-labelledby"?: string | undefined;
  /** 中身をすぐに読み上げさせる知らせにするか(alert)。 */
  role?: "alert" | undefined;
  /** 並べる子。 */
  children: ReactNode;
};

/** 子を縦に、決めた空きで並べる箱。 */
export const Stack = ({
  gap = 4,
  align = "stretch",
  as: Element = "div",
  className,
  role,
  "aria-labelledby": labelledBy,
  children,
}: StackProps): ReactNode => (
  <Element
    aria-labelledby={labelledBy}
    className={stack({ gap, align, className })}
    role={role}
  >
    {children}
  </Element>
);
