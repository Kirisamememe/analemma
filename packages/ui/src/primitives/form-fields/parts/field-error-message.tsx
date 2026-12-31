import type { ReactNode } from "react";
import { FieldError } from "react-aria-components";

import { typography } from "@analemma/ui/typography";

/** 入力欄のエラーメッセージに渡す値。 */
type Props = {
  /** 呼び出し元から渡すエラーメッセージ。 */
  children?: string | undefined;
};

/** 入力欄のエラーメッセージ。 */
export const FieldErrorMessage = ({ children }: Props): ReactNode => (
  <FieldError
    className={typography({ role: "caption", className: "text-danger" })}
  >
    {children}
  </FieldError>
);
