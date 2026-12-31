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
      /** コンテナとして描画する要素。 */
      as?: "div" | undefined;
      /** コンテナの要素の参照。 */
      ref?: Ref<HTMLDivElement> | undefined;
    }
  | {
      /** コンテナとして描画する要素。 */
      as: "span";
      /** コンテナの要素の参照。 */
      ref?: Ref<HTMLSpanElement> | undefined;
    }
  | {
      /** コンテナとして描画する要素。 */
      as: "section" | "main" | "aside" | "nav";
      /** コンテナの要素の参照。 */
      ref?: Ref<HTMLElement> | undefined;
    }
  | {
      /** コンテナとして描画する要素。 */
      as: "ul";
      /** コンテナの要素の参照。 */
      ref?: Ref<HTMLUListElement> | undefined;
    }
  | {
      /** コンテナとして描画する要素。 */
      as: "ol";
      /** コンテナの要素の参照。 */
      ref?: Ref<HTMLOListElement> | undefined;
    }
  | {
      /** コンテナとして描画する要素。 */
      as: "dl";
      /** コンテナの要素の参照。 */
      ref?: Ref<HTMLDListElement> | undefined;
    }
  | {
      /** コンテナとして描画する要素。 */
      as: "label";
      /** コンテナの要素の参照。 */
      ref?: Ref<HTMLLabelElement> | undefined;
    }
  | {
      /** コンテナとして描画する要素。 */
      as: "output";
      /** コンテナの要素の参照。 */
      ref?: Ref<HTMLOutputElement> | undefined;
    };

/** 子を縦に並べるコンテナに渡す値。 */
type Props = VStackElement & {
  /** 子の間の gap。 */
  gap?: Space;
  /** 子の横の揃え方。 */
  align?: "stretch" | "start" | "center";
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** コンテナの名前になる見出しの ID。 */
  "aria-labelledby"?: string | undefined;
  /** コンテナのアクセシブルな名前。 */
  "aria-label"?: string | undefined;
  /** スクリーンリーダーから隠すか。 */
  "aria-hidden"?: boolean | undefined;
  /** 中身をすぐに読み上げさせる知らせにするか(alert)。 */
  role?: "alert" | undefined;
  /** focus の順序。 */
  tabIndex?: number | undefined;
  /** 並べる子。 */
  children: ReactNode;
};

/** 子を縦に、決めた gap で並べるコンテナ。 */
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
  const attributes = {
    "aria-hidden": ariaHidden,
    "aria-label": ariaLabel,
    "aria-labelledby": labelledBy,
    role,
    tabIndex,
  };

  const boxClassName = vStack({ gap, align, className });

  switch (as) {
    case undefined:
    case "div":
      return (
        <div {...attributes} className={boxClassName} ref={ref}>
          {children}
        </div>
      );
    case "span":
      return (
        <span {...attributes} className={boxClassName} ref={ref}>
          {children}
        </span>
      );
    case "section":
      return (
        <section {...attributes} className={boxClassName} ref={ref}>
          {children}
        </section>
      );
    case "main":
      return (
        <main {...attributes} className={boxClassName} ref={ref}>
          {children}
        </main>
      );
    case "aside":
      return (
        <aside {...attributes} className={boxClassName} ref={ref}>
          {children}
        </aside>
      );
    case "nav":
      return (
        <nav {...attributes} className={boxClassName} ref={ref}>
          {children}
        </nav>
      );
    case "ul":
      return (
        <ul {...attributes} className={boxClassName} ref={ref}>
          {children}
        </ul>
      );
    case "ol":
      return (
        <ol {...attributes} className={boxClassName} ref={ref}>
          {children}
        </ol>
      );
    case "dl":
      return (
        <dl {...attributes} className={boxClassName} ref={ref}>
          {children}
        </dl>
      );
    case "label":
      return (
        <label {...attributes} className={boxClassName} ref={ref}>
          {children}
        </label>
      );
    case "output":
      return (
        <output {...attributes} className={boxClassName} ref={ref}>
          {children}
        </output>
      );
  }
};
