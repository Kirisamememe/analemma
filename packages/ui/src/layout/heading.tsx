import type { ReactNode, Ref } from "react";

import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

const heading = tv({ base: "wrap-anywhere" });

const VARIANTS = { 1: "page", 2: "section", 3: "section" } as const;

/** 見出しに渡す値。 */
type Props = {
  /** 見出しを参照する ID。 */
  id?: string | undefined;
  /** 見出しのレベル(h1〜h3)。 */
  level: 1 | 2 | 3;
  /** 文字の役割(既定は見出しのレベルから決める)。 */
  variant?: "page" | "page-header" | "section" | "display";
  /** 数字の字体で組むか。 */
  numeric?: boolean | undefined;
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** 見出しの要素の参照。 */
  ref?: Ref<HTMLHeadingElement> | undefined;
  /** 見出しの中身。 */
  children: ReactNode;
};

/** 見出しのレベルと文字の役割を決めた見出し。 */
export const Heading = ({
  id,
  level,
  variant,
  numeric,
  className,
  ref,
  children,
}: Props): ReactNode => {
  const Element = `h${level}` as const;

  return (
    <Element
      className={heading({
        className: [
          typography({ role: variant ?? VARIANTS[level], numeric }),
          className,
        ],
      })}
      id={id}
      ref={ref}
    >
      {children}
    </Element>
  );
};
