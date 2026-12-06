import type { ReactNode, Ref } from "react";

import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

const tone = tv({
  variants: {
    truncate: { true: "truncate", false: "wrap-anywhere" },
    tone: {
      default: "",
      muted: "text-fg-muted",
      danger: "text-danger",
    },
  },
});

type TextElement =
  | {
      /** 文字を包む要素。 */
      as?: "p" | undefined;
      /** 要素の参照。 */
      ref?: Ref<HTMLParagraphElement> | undefined;
    }
  | {
      /** 文字を包む要素。 */
      as: "span";
      /** 要素の参照。 */
      ref?: Ref<HTMLSpanElement> | undefined;
    }
  | {
      /** 文字を包む要素。 */
      as: "div";
      /** 要素の参照。 */
      ref?: Ref<HTMLDivElement> | undefined;
    };

/** Text に渡す値。 */
type TextProps = TextElement & {
  /** このテキストを説明として参照する ID。 */
  id?: string;
  /** 文字の役割。 */
  variant?: "body" | "body-long" | "caption" | "label";
  /** 文字の色の用途。 */
  tone?: "default" | "muted" | "danger";
  /** 1行に収め、入りきらない分を省略するか。 */
  truncate?: boolean;
  /** 中身の言語(画面と違うときだけ)。 */
  lang?: string;
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** テキストの中身。 */
  children: ReactNode;
};

/** 文字の役割で大きさと太さを決めたテキスト。 */
export const Text = ({
  as,
  ref,
  variant = "body",
  tone: color = "default",
  id,
  lang,
  truncate = false,
  className,
  children,
}: TextProps): ReactNode => {
  switch (as) {
    case undefined:
    case "p":
      return (
        <p
          className={tone({
            tone: color,
            truncate,
            className: [typography({ role: variant }), className],
          })}
          id={id}
          lang={lang}
          ref={ref}
        >
          {children}
        </p>
      );
    case "span":
      return (
        <span
          className={tone({
            tone: color,
            truncate,
            className: [typography({ role: variant }), className],
          })}
          id={id}
          lang={lang}
          ref={ref}
        >
          {children}
        </span>
      );
    case "div":
      return (
        <div
          className={tone({
            tone: color,
            truncate,
            className: [typography({ role: variant }), className],
          })}
          id={id}
          lang={lang}
          ref={ref}
        >
          {children}
        </div>
      );
  }
};
