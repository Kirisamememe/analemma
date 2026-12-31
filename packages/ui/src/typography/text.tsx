import type { ReactNode, Ref } from "react";

import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";

import { typography } from "./styles";

const tone = tv({
  variants: {
    truncate: { true: "min-w-0 truncate", false: "wrap-anywhere" },
    tone: {
      default: "",
      muted: "text-fg-muted",
      danger: "text-danger",
      warning: "text-warning",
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
    }
  | {
      /** 文字を包む要素。 */
      as: "output";
      /** 要素の参照。 */
      ref?: Ref<HTMLOutputElement> | undefined;
    };

/** Text に渡す値。 */
type Props = TextElement & {
  /** このテキストを説明として参照する ID。 */
  id?: string | undefined;
  /** 文字の役割。 */
  variant?:
    | "body"
    | "body-long"
    | "caption"
    | "caption-bold"
    | "count"
    | "label"
    | "section"
    | "page-header";
  /** 数字のフォントで組むか。 */
  numeric?: boolean | undefined;
  /** 文字の色の用途。 */
  tone?: "default" | "muted" | "danger" | "warning";
  /** 1行に収め、入りきらない分を省略するか。 */
  truncate?: boolean;
  /** 中身の言語(画面と違うときだけ)。 */
  lang?: string | undefined;
  /** 補足として表示する title 属性。 */
  title?: string | undefined;
  /** ARIA の `role`。 */
  role?: "alert" | "status" | undefined;
  /** スクリーンリーダーから隠すか。 */
  "aria-hidden"?: boolean | undefined;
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
  numeric,
  tone: color = "default",
  id,
  lang,
  title,
  role,
  "aria-hidden": ariaHidden,
  truncate = false,
  className,
  children,
}: Props): ReactNode => {
  const attributes = {
    "aria-hidden": ariaHidden,
    id,
    lang,
    role,
    title,
  };

  const textClassName = tone({
    tone: color,
    truncate,
    className: [typography({ role: variant, numeric }), className],
  });

  switch (as) {
    case undefined:
    case "p":
      return (
        <p {...attributes} className={textClassName} ref={ref}>
          {children}
        </p>
      );
    case "span":
      return (
        <span {...attributes} className={textClassName} ref={ref}>
          {children}
        </span>
      );
    case "div":
      return (
        <div {...attributes} className={textClassName} ref={ref}>
          {children}
        </div>
      );
    case "output":
      return (
        <output {...attributes} className={textClassName} ref={ref}>
          {children}
        </output>
      );
  }
};
