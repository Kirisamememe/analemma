import type { ReactNode, Ref } from "react";

import { type ClassName, merge } from "@analemma/ui/merge";

const widthClassNames = {
  narrow: "max-w-sm",
  form: "max-w-xl",
  page: "max-w-2xl",
} as const;

/** 画面の種別に応じた幅で中身を中央に寄せる箱に渡す値。 */
type Props = {
  /** 画面の種別に応じた最大幅。 */
  width: "narrow" | "form" | "page";
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** 箱の要素の参照。 */
  ref?: Ref<HTMLDivElement> | undefined;
  /** 寄せる中身。 */
  children: ReactNode;
};

/** 画面の種別に応じた幅で中身を絞り、左右の中央に寄せる箱。 */
export const PageContainer = ({
  width,
  className,
  ref,
  children,
}: Props): ReactNode => (
  <div
    className={merge("mx-auto w-full px-4", widthClassNames[width], className)}
    ref={ref}
  >
    {children}
  </div>
);
