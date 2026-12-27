import type { ReactNode } from "react";

import { type ClassName, merge } from "@analemma/ui/merge";

const widthClassNames = {
  narrow: "max-w-sm",
  form: "max-w-xl",
  page: "max-w-2xl",
  "form-with-panel": "max-w-xl @md:max-w-242",
} as const;

/** 画面の種別に応じた幅で中身を中央に寄せる箱に渡す値。 */
type Props = {
  /** 画面の種別に応じた最大幅。 */
  width: "narrow" | "form" | "page" | "form-with-panel";
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** 寄せる中身。 */
  children: ReactNode;
};

/** 画面の種別に応じた幅で中身を絞り、左右の中央に寄せる箱。 */
export const PageContainer = ({
  width,
  className,
  children,
}: Props): ReactNode => (
  <div
    className={merge("mx-auto w-full px-4", widthClassNames[width], className)}
  >
    {children}
  </div>
);
