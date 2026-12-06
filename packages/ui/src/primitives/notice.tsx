import type { ReactNode, Ref } from "react";

import type { ClassName } from "@analemma/ui/merge";
import { Icon, type IconName } from "@analemma/ui/primitives/graphics";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

const notice = tv({
  slots: {
    root: "rounded-control border px-3 py-2",
    mark: "flex h-5 shrink-0 items-center", // 本文の1行(20px)の中央に、アイコンを置く
    content: "min-w-0 grow",
  },
  variants: {
    tone: {
      info: { root: "border-info bg-info/10 text-info" },
      success: { root: "border-success bg-success/10 text-success" },
      warning: { root: "border-warning bg-warning/10 text-warning" },
      danger: { root: "border-danger bg-danger/10 text-danger" },
    },
    hasIcon: { true: { root: "flex items-start gap-2" } },
  },
});

/** `Notice` に渡す値。 */
type NoticeProps = {
  /** 知らせの用途。 */
  tone: "info" | "success" | "warning" | "danger";
  /** 1行目の先頭に添えるアイコン。 */
  icon?: IconName | undefined;
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** 知らせの要素の参照。 */
  ref?: Ref<HTMLDivElement> | undefined;
  /** 知らせの中身。 */
  children: ReactNode;
};

/** 画面の中に残す知らせ(誤りはすぐに読み上げる)。 */
export const Notice = ({
  tone,
  icon,
  className,
  ref,
  children,
}: NoticeProps): ReactNode => {
  const { root, mark, content } = notice({ tone, hasIcon: icon !== undefined });

  return (
    <div
      className={root({ className: [typography({ role: "body" }), className] })}
      ref={ref}
      role={tone === "danger" ? "alert" : "status"}
    >
      {icon === undefined ? (
        children
      ) : (
        <>
          <span className={mark()}>
            <Icon name={icon} />
          </span>
          <div className={content()}>{children}</div>
        </>
      )}
    </div>
  );
};
