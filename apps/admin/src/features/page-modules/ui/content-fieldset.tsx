import type { ReactNode } from "react";

import { Fieldset } from "@analemma/ui/primitives/form-fields";

type Props = {
  /** 見出しの ID。 */
  titleId: string;
  /** エラーの文の ID。 */
  errorId: string;
  /** まとまりに結び付いたエラーがあるか。 */
  invalid: boolean;
  /** まとまりの見出しと中身。 */
  children: ReactNode;
};

/** まとまりに見出しとエラーの説明を結び付ける fieldset。 */
export const ContentFieldset = ({
  titleId,
  errorId,
  invalid,
  children,
}: Props): ReactNode => (
  <Fieldset
    aria-describedby={invalid ? errorId : undefined}
    aria-labelledby={titleId}
    className="outline-hidden focus-visible:*:first:focus-ring"
    isInvalid={invalid}
    tabIndex={invalid ? -1 : undefined}
  >
    {children}
  </Fieldset>
);
