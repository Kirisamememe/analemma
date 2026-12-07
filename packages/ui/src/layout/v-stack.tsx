import type { ReactNode, Ref } from "react";

import { GAP_VARIANTS, type Space } from "@analemma/ui/layout/space";
import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";

const vStack = tv({
  base: "flex min-w-0 flex-col",
  variants: {
    gap: GAP_VARIANTS,
    align: {
      stretch: "items-stretch",
      start: "items-start",
      center: "items-center",
    },
  },
});

type VStackElement =
  | {
      /** 箱にする要素。 */
      as?: "div" | undefined;
      /** 箱の要素の参照。 */
      ref?: Ref<HTMLDivElement> | undefined;
    }
  | {
      /** 箱にする要素。 */
      as: "span";
      /** 箱の要素の参照。 */
      ref?: Ref<HTMLSpanElement> | undefined;
    }
  | {
      /** 箱にする要素。 */
      as: "section" | "main" | "aside" | "nav";
      /** 箱の要素の参照。 */
      ref?: Ref<HTMLElement> | undefined;
    }
  | {
      /** 箱にする要素。 */
      as: "ul";
      /** 箱の要素の参照。 */
      ref?: Ref<HTMLUListElement> | undefined;
    }
  | {
      /** 箱にする要素。 */
      as: "ol";
      /** 箱の要素の参照。 */
      ref?: Ref<HTMLOListElement> | undefined;
    }
  | {
      /** 箱にする要素。 */
      as: "dl";
      /** 箱の要素の参照。 */
      ref?: Ref<HTMLDListElement> | undefined;
    }
  | {
      /** 箱にする要素。 */
      as: "label";
      /** 箱の要素の参照。 */
      ref?: Ref<HTMLLabelElement> | undefined;
    }
  | {
      /** 箱にする要素。 */
      as: "output";
      /** 箱の要素の参照。 */
      ref?: Ref<HTMLOutputElement> | undefined;
    };

/** 縦に並べる箱に渡す値。 */
type Props = VStackElement & {
  /** 子の間の空き。 */
  gap?: Space;
  /** 子の横の揃え方。 */
  align?: "stretch" | "start" | "center";
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** 箱の名前になる見出しの ID。 */
  "aria-labelledby"?: string | undefined;
  /** 箱のアクセシブルな名前。 */
  "aria-label"?: string | undefined;
  /** 読み上げから隠すか。 */
  "aria-hidden"?: boolean | undefined;
  /** 中身をすぐに読み上げさせる知らせにするか(alert)。 */
  role?: "alert" | undefined;
  /** focus の順序。 */
  tabIndex?: number | undefined;
  /** 並べる子。 */
  children: ReactNode;
};

/** 子を縦に、決めた空きで並べる箱。 */
export const VStack = ({
  as,
  ref,
  gap = 4,
  align = "stretch",
  className,
  role,
  tabIndex,
  "aria-labelledby": labelledBy,
  "aria-label": ariaLabel,
  "aria-hidden": ariaHidden,
  children,
}: Props): ReactNode => {
  switch (as) {
    case undefined:
    case "div":
      return (
        <div
          aria-hidden={ariaHidden}
          aria-label={ariaLabel}
          aria-labelledby={labelledBy}
          className={vStack({ gap, align, className })}
          ref={ref}
          role={role}
          tabIndex={tabIndex}
        >
          {children}
        </div>
      );
    case "span":
      return (
        <span
          aria-hidden={ariaHidden}
          aria-label={ariaLabel}
          aria-labelledby={labelledBy}
          className={vStack({ gap, align, className })}
          ref={ref}
          role={role}
          tabIndex={tabIndex}
        >
          {children}
        </span>
      );
    case "section":
      return (
        <section
          aria-hidden={ariaHidden}
          aria-label={ariaLabel}
          aria-labelledby={labelledBy}
          className={vStack({ gap, align, className })}
          ref={ref}
          role={role}
          tabIndex={tabIndex}
        >
          {children}
        </section>
      );
    case "main":
      return (
        <main
          aria-hidden={ariaHidden}
          aria-label={ariaLabel}
          aria-labelledby={labelledBy}
          className={vStack({ gap, align, className })}
          ref={ref}
          role={role}
          tabIndex={tabIndex}
        >
          {children}
        </main>
      );
    case "aside":
      return (
        <aside
          aria-hidden={ariaHidden}
          aria-label={ariaLabel}
          aria-labelledby={labelledBy}
          className={vStack({ gap, align, className })}
          ref={ref}
          role={role}
          tabIndex={tabIndex}
        >
          {children}
        </aside>
      );
    case "nav":
      return (
        <nav
          aria-hidden={ariaHidden}
          aria-label={ariaLabel}
          aria-labelledby={labelledBy}
          className={vStack({ gap, align, className })}
          ref={ref}
          role={role}
          tabIndex={tabIndex}
        >
          {children}
        </nav>
      );
    case "ul":
      return (
        <ul
          aria-hidden={ariaHidden}
          aria-label={ariaLabel}
          aria-labelledby={labelledBy}
          className={vStack({ gap, align, className })}
          ref={ref}
          role={role}
          tabIndex={tabIndex}
        >
          {children}
        </ul>
      );
    case "ol":
      return (
        <ol
          aria-hidden={ariaHidden}
          aria-label={ariaLabel}
          aria-labelledby={labelledBy}
          className={vStack({ gap, align, className })}
          ref={ref}
          role={role}
          tabIndex={tabIndex}
        >
          {children}
        </ol>
      );
    case "dl":
      return (
        <dl
          aria-hidden={ariaHidden}
          aria-label={ariaLabel}
          aria-labelledby={labelledBy}
          className={vStack({ gap, align, className })}
          ref={ref}
          role={role}
          tabIndex={tabIndex}
        >
          {children}
        </dl>
      );
    case "label":
      return (
        <label
          aria-hidden={ariaHidden}
          aria-label={ariaLabel}
          aria-labelledby={labelledBy}
          className={vStack({ gap, align, className })}
          ref={ref}
          role={role}
          tabIndex={tabIndex}
        >
          {children}
        </label>
      );
    case "output":
      return (
        <output
          aria-hidden={ariaHidden}
          aria-label={ariaLabel}
          aria-labelledby={labelledBy}
          className={vStack({ gap, align, className })}
          ref={ref}
          role={role}
          tabIndex={tabIndex}
        >
          {children}
        </output>
      );
  }
};
